import type { AuthContext } from "@/lib/auth/types";
import { assertOpportunityOwned } from "@/lib/auth/ownership";
import { getRankedOpportunitiesForUser } from "@/lib/ranking";
import { getVerificationSummary } from "@/lib/verification";
import { explainVerification, primaryVerificationExplanation } from "@/lib/verification/explain";
import { getFinancialSummaryForUser, explainFinancialMetricForUser } from "@/lib/finance";
import { executeSavedSearch, listSavedSearches } from "@/lib/search/saved-search-service";
import { searchTimelineEvents } from "@/lib/timeline/service";
import type { TimelineSearchFilters } from "@/lib/timeline/types";
import { getOrRunAnalysis, compareOpportunityIds } from "@/lib/services/analyst";
import { getPlannerProjects, getProjectPlannerDetail } from "@/lib/services/planner";
import { getIntegrationHubDashboard } from "@/lib/services/connectors";
import { getVaultDashboard } from "@/lib/services/vault";
import { getFollowUpsForStage } from "@/lib/automation/followups";
import { prisma } from "@/lib/prisma";
import { validateToolInvocation } from "../safety/guards";
import type { ToolInvocation, ToolResult } from "../types";

export const TOOL_REGISTRY = {
  ranking: "ranking",
  verification: "verification",
  financial: "financial_truth",
  search: "saved_search",
  timeline: "timeline",
  analyst: "analyst",
  projects: "planner",
  connectors: "connectors",
  vault: "vault",
  workflow: "workflow",
} as const;

export type ToolName = keyof typeof TOOL_REGISTRY;

export async function invokeTool<T = unknown>(
  inv: ToolInvocation,
  ctx: AuthContext,
): Promise<ToolResult<T>> {
  validateToolInvocation(inv);
  const sourceModule = TOOL_REGISTRY[inv.tool as ToolName] ?? inv.tool;

  try {
    switch (inv.tool) {
      case "ranking": {
        const result = await getRankedOpportunitiesForUser({
          userId: ctx.userId,
          context: (inv.input.context as "DASHBOARD") ?? "DASHBOARD",
          limit: (inv.input.limit as number) ?? 20,
        });
        return { tool: inv.tool, ok: true, data: result as T, module: sourceModule };
      }
      case "verification": {
        const oppId = inv.input.opportunityId as string;
        await assertOpportunityOwned(ctx.userId, oppId);
        const summary = await getVerificationSummary(oppId, ctx.userId);
        return { tool: inv.tool, ok: true, data: summary as T, module: sourceModule };
      }
      case "financial": {
        const summary = await getFinancialSummaryForUser(ctx.userId);
        return { tool: inv.tool, ok: true, data: summary as T, module: sourceModule };
      }
      case "search": {
        if (inv.input.savedSearchId) {
          const result = await executeSavedSearch(ctx.userId, inv.input.savedSearchId as string);
          return { tool: inv.tool, ok: true, data: result as T, module: sourceModule };
        }
        const searches = await listSavedSearches(ctx.userId);
        return { tool: inv.tool, ok: true, data: searches as T, module: sourceModule };
      }
      case "timeline": {
        const filters = (inv.input.filters ?? {}) as TimelineSearchFilters;
        const events = await searchTimelineEvents(ctx.userId, filters, {
          limit: (inv.input.limit as number) ?? 50,
        });
        return { tool: inv.tool, ok: true, data: events as T, module: sourceModule };
      }
      case "analyst": {
        const oppId = inv.input.opportunityId as string;
        await assertOpportunityOwned(ctx.userId, oppId);
        if (inv.input.compareIds) {
          const data = await compareOpportunityIds(inv.input.compareIds as string[]);
          return { tool: inv.tool, ok: true, data: data as T, module: sourceModule };
        }
        const data = await getOrRunAnalysis(oppId);
        return { tool: inv.tool, ok: true, data: data as T, module: sourceModule };
      }
      case "projects": {
        if (inv.input.projectId && ctx.profileId) {
          await prisma.project.findFirstOrThrow({
            where: { id: inv.input.projectId as string, userId: ctx.userId },
          });
          const detail = await getProjectPlannerDetail(inv.input.projectId as string);
          return { tool: inv.tool, ok: true, data: detail as T, module: sourceModule };
        }
        if (ctx.profileId) {
          const projects = await getPlannerProjects(ctx.profileId);
          return { tool: inv.tool, ok: true, data: projects as T, module: sourceModule };
        }
        return { tool: inv.tool, ok: false, error: "No active profile", module: sourceModule };
      }
      case "connectors": {
        const dash = await getIntegrationHubDashboard(ctx.userId);
        return { tool: inv.tool, ok: true, data: dash as T, module: sourceModule };
      }
      case "vault": {
        const dash = await getVaultDashboard(ctx.profileId ?? undefined);
        return { tool: inv.tool, ok: true, data: dash as T, module: sourceModule };
      }
      case "workflow": {
        const stage = inv.input.stage as string | undefined;
        if (stage) {
          const followUps = getFollowUpsForStage(stage as never);
          return { tool: inv.tool, ok: true, data: followUps as T, module: sourceModule };
        }
        return { tool: inv.tool, ok: false, error: "Stage required", module: sourceModule };
      }
      default:
        return { tool: inv.tool, ok: false, error: "Unknown tool", module: sourceModule };
    }
  } catch (err) {
    return {
      tool: inv.tool,
      ok: false,
      error: err instanceof Error ? err.message : "Tool failed",
      module: sourceModule,
    };
  }
}

export { explainVerification, primaryVerificationExplanation, explainFinancialMetricForUser };
