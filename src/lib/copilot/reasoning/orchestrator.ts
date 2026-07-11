import type { AuthContext } from "@/lib/auth/types";
import { parseCommand } from "../commands/parser";
import { buildCopilotContext } from "../context/builder";
import { updateSessionMemory, getSessionMemory } from "../memory/session";
import { sanitizeCopilotOutput, detectHallucinationRisk } from "../safety/guards";
import { createGrounding, standardDisclaimers } from "../grounding/rules";
import type { CopilotResponse } from "../types";
import {
  buildDailyBrief,
  adviseOpportunity,
  adviseProject,
  adviseConnectors,
  adviseFinancial,
  adviseVerification,
  narrateTimeline,
  assistSearch,
  assistWorkflow,
  adviseMissingDocuments,
  compareOpportunities,
  buildHelpResponse,
  adviseBusinessWealth,
} from "../advisors";
import { getRankedOpportunitiesForUser } from "@/lib/ranking";
import { primaryRankReason } from "@/lib/ranking/explain";
import { assertOpportunityOwned } from "@/lib/auth/ownership";

export interface OrchestrateInput {
  message: string;
  sessionId: string;
  ctx: AuthContext;
  opportunityId?: string;
  projectId?: string;
}

/** Main LootLord orchestrator — routes intents to canonical advisors. */
export async function orchestrateCopilot(input: OrchestrateInput): Promise<CopilotResponse> {
  const memory = getSessionMemory(input.sessionId, input.ctx.userId);
  const cmd = parseCommand(input.message, {
    currentOpportunityId: input.opportunityId ?? memory.currentOpportunityId,
    currentProjectId: input.projectId ?? memory.currentProjectId,
  });

  updateSessionMemory(input.sessionId, input.ctx.userId, {
    currentTopic: cmd.intent,
    currentOpportunityId: cmd.params.opportunityId ?? input.opportunityId,
    currentProjectId: cmd.params.projectId ?? input.projectId,
  }, input.message);

  const context = await buildCopilotContext(input.ctx);

  let response: CopilotResponse;

  switch (cmd.intent) {
    case "daily_brief":
    case "priorities":
      response = buildDailyBrief(context);
      break;
    case "explain_opportunity":
      if (!cmd.params.opportunityId) {
        response = unknownResponse("Specify an opportunity to explain.");
        break;
      }
      response = await adviseOpportunity(input.ctx, cmd.params.opportunityId);
      break;
    case "explain_ranking":
      if (!cmd.params.opportunityId && context.topPriorities[0]) {
        cmd.params.opportunityId = context.topPriorities[0].id;
      }
      if (!cmd.params.opportunityId) {
        response = unknownResponse("No opportunity to explain ranking for.");
        break;
      }
      response = await explainRanking(input.ctx, cmd.params.opportunityId);
      break;
    case "compare_opportunities":
      response = cmd.params.opportunityIds?.length
        ? await compareOpportunities(input.ctx, cmd.params.opportunityIds)
        : unknownResponse("Provide opportunity IDs to compare.");
      break;
    case "search_assistant":
    case "expiring_opportunities":
      if (cmd.intent === "expiring_opportunities") {
        response = buildExpiringResponse(context);
      } else {
        response = await assistSearch(input.ctx, cmd);
      }
      break;
    case "connector_advisor":
      response = await adviseConnectors(input.ctx);
      break;
    case "project_advisor":
      if (cmd.params.projectId) {
        response = await adviseProject(input.ctx, cmd.params.projectId);
      } else if (context.projectsAtRisk[0]) {
        response = await adviseProject(input.ctx, context.projectsAtRisk[0].id);
      } else {
        response = unknownResponse("No projects requiring attention.");
      }
      break;
    case "financial_advisor":
    case "highest_roi":
    case "funding_status":
      response = await adviseFinancial(input.ctx);
      break;
    case "business_wealth_advisor":
      response = await adviseBusinessWealth(input.ctx);
      break;
    case "verification_advisor":
      if (!cmd.params.opportunityId) {
        response = unknownResponse("Specify an opportunity for verification explanation.");
        break;
      }
      response = await adviseVerification(input.ctx, cmd.params.opportunityId);
      break;
    case "timeline_narrator":
      response = await narrateTimeline(input.ctx, cmd.params.period ?? "today");
      break;
    case "workflow_assistant":
    case "missing_documents":
      response = cmd.intent === "missing_documents"
        ? await adviseMissingDocuments(input.ctx)
        : await assistWorkflow(input.ctx, cmd.params.opportunityId);
      break;
    case "general_help":
      response = buildHelpResponse();
      break;
    default:
      response = unknownResponse(
        context.topPriorities[0]
          ? `I didn't recognize that command. Your top priority is "${context.topPriorities[0].title}".`
          : "I didn't recognize that command. Try: What should I work on today?",
      );
  }

  const risks = detectHallucinationRisk(response.summary);
  if (risks.length > 0) {
    response.grounding.confidenceLimitations.push(...risks);
  }

  response.summary = sanitizeCopilotOutput(response.summary);
  return response;
}

async function explainRanking(ctx: AuthContext, opportunityId: string): Promise<CopilotResponse> {
  await assertOpportunityOwned(ctx.userId, opportunityId);
  const ranked = await getRankedOpportunitiesForUser({ userId: ctx.userId, context: "DASHBOARD", limit: 100 });
  const result = ranked.items.find((r) => r.opportunityId === opportunityId);

  if (!result) {
    return unknownResponse("Ranking data not available for this opportunity in dashboard context.");
  }

  return {
    intent: "explain_ranking",
    summary: primaryRankReason(result),
    sections: [
      {
        heading: "Why this rank?",
        body: `Rank score ${result.rankScore} (${result.rankBand}).`,
        bullets: result.reasons,
      },
      {
        heading: "Warnings",
        body: result.warnings.length ? "Factors reducing confidence:" : "No ranking warnings.",
        bullets: result.warnings,
      },
      {
        heading: "Missing inputs",
        body: result.missingInputs.length ? "Data gaps affecting rank:" : "No missing ranking inputs.",
        bullets: result.missingInputs,
      },
    ],
    recommendations: [],
    grounding: createGrounding(
      [{ source: "ranking", module: "ranking", label: "Rank score", value: result.rankScore, recordId: opportunityId }],
      ["ranking"],
      result.missingInputs,
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["Explain this opportunity", "Compare with alternatives"],
  };
}

function buildExpiringResponse(context: Awaited<ReturnType<typeof buildCopilotContext>>): CopilotResponse {
  return {
    intent: "expiring_opportunities",
    summary: `${context.expiringSoon.length} opportunities expiring within 14 days.`,
    sections: [
      {
        heading: "Expiring Soon",
        body: "From command center deadline query.",
        bullets: context.expiringSoon.map((o) => `${o.title} — ${o.daysUntil ?? "?"} days remaining`),
      },
    ],
    recommendations: context.expiringSoon.slice(0, 3).map((o) => ({
      title: o.title,
      reason: `Deadline in ${o.daysUntil ?? "?"} days`,
      evidence: [`opportunity ${o.id}`],
      confidence: "high",
    })),
    grounding: createGrounding(
      context.expiringSoon.map((o) => ({ source: "command-center", module: "ranking", label: o.title, recordId: o.id })),
      ["ranking", "command-center"],
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["What should I work on today?"],
  };
}

function unknownResponse(message: string): CopilotResponse {
  return {
    intent: "unknown",
    summary: message,
    sections: [{ heading: "Information", body: message }],
    recommendations: [],
    grounding: createGrounding([], ["copilot"], [message]),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["What can you do?", "What should I work on today?"],
  };
}
