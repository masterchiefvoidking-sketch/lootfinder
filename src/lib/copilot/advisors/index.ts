import type { OpportunityCategory } from "@/generated/prisma/client";
import type { AuthContext } from "@/lib/auth/types";
import { minorToDollars, primaryFinancialExplanation } from "@/lib/finance";
import { primaryRankReason } from "@/lib/ranking/explain";
import { getRankedOpportunitiesForUser } from "@/lib/ranking";
import { getFinancialSummaryForUser } from "@/lib/finance";
import { getVerificationSummary } from "@/lib/verification";
import { primaryVerificationExplanation } from "@/lib/verification/explain";
import { getOrRunAnalysis, compareOpportunityIds } from "@/lib/services/analyst";
import { getProjectPlannerDetail } from "@/lib/services/planner";
import { getIntegrationHubDashboard } from "@/lib/services/connectors";
import { getVaultDashboard } from "@/lib/services/vault";
import { discoverySearch } from "@/lib/services/discovery";
import type { DiscoverySearchFilters } from "@/lib/discovery/types";
import { getBusinessWealthDashboard } from "@/lib/business";
import { assertOpportunityOwned } from "@/lib/auth/ownership";
import { searchTimelineEvents } from "@/lib/timeline/service";
import { prisma } from "@/lib/prisma";
import { createGrounding, standardDisclaimers, missingDataMessage } from "../grounding/rules";
import { sanitizeCopilotOutput } from "../safety/guards";
import type { CopilotContext, CopilotEvidence, CopilotResponse, ParsedCommand } from "../types";

function evidence(source: string, module: string, label: string, value?: string | number | null, recordId?: string): CopilotEvidence {
  return { source, module, label, value, recordId, timestamp: new Date().toISOString() };
}

export function buildDailyBrief(context: CopilotContext): CopilotResponse {
  const ev: CopilotEvidence[] = [
    evidence("command-center", "ranking", "Total opportunities", context.stats.totalOpportunities),
    evidence("command-center", "ranking", "Expiring soon", context.stats.expiringCount),
    evidence("notifications", "notifications", "Unread", context.unreadNotifications),
  ];

  const priorityBullets = context.topPriorities.map(
    (p, i) => `${i + 1}. ${p.title} (rank ${p.rankScore}) — ${p.reason}`,
  );

  const sections = [
    {
      heading: "Today's Priorities",
      body: context.topPriorities.length
        ? "Based on canonical ranking for your dashboard context."
        : missingDataMessage("ranked opportunities"),
      bullets: priorityBullets,
    },
    {
      heading: "Expiring Soon",
      body: context.expiringSoon.length ? `${context.expiringSoon.length} opportunities have deadlines within 14 days.` : "No expiring deadlines in the next 14 days.",
      bullets: context.expiringSoon.map((o) => `${o.title} — ${o.daysUntil ?? "?"} days`),
    },
    {
      heading: "Attention Required",
      body: "Issues surfaced from connectors, verification, and projects.",
      bullets: [
        ...context.connectorIssues.map((c) => `Connector issue: ${c.name} (${c.status})`),
        ...(context.verificationIssues > 0 ? [`${context.verificationIssues} evidence records below confidence threshold`] : []),
        ...context.projectsAtRisk.map((p) => `Project at risk: ${p.name} — ${p.reason}`),
        ...(context.unreadNotifications > 0 ? [`${context.unreadNotifications} unread notifications`] : ["No unread notifications"]),
      ],
    },
  ];

  if (context.financialSummary) {
    sections.push({
      heading: "Financial Snapshot",
      body: "From financial truth module — not recalculated by LootLord.",
      bullets: [
        `Confirmed net benefit: $${minorToDollars(BigInt(context.financialSummary.totalValueMinor)).toLocaleString()}`,
        `Expected value pending: $${minorToDollars(BigInt(context.financialSummary.pendingMinor)).toLocaleString()}`,
      ],
    });
    ev.push(evidence("finance", "financial_truth", "Confirmed net benefit", context.financialSummary.totalValueMinor));
  }

  return {
    intent: "daily_brief",
    summary: sanitizeCopilotOutput(
      context.topPriorities[0]
        ? `Start with "${context.topPriorities[0].title}" — ${context.topPriorities[0].reason}.`
        : "No ranked priorities available. Add opportunities or run a saved search.",
    ),
    sections,
    recommendations: context.topPriorities.slice(0, 3).map((p) => ({
      title: p.title,
      reason: p.reason,
      evidence: [`ranking-v1 score ${p.rankScore}`],
      confidence: "high" as const,
      expectedBenefit: "Highest canonical rank on your dashboard",
    })),
    grounding: createGrounding(ev, ["ranking", "command-center", "notifications", "financial_truth"]),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["Explain this opportunity", "Show expiring rebates", "Summarize today's activity"],
  };
}

export async function adviseOpportunity(ctx: AuthContext, opportunityId: string): Promise<CopilotResponse> {
  await assertOpportunityOwned(ctx.userId, opportunityId);
  const [analysis, verification, ranked, opp] = await Promise.all([
    getOrRunAnalysis(opportunityId),
    getVerificationSummary(opportunityId, ctx.userId),
    getRankedOpportunitiesForUser({ userId: ctx.userId, context: "DASHBOARD", limit: 50 }),
    prisma.opportunity.findFirstOrThrow({ where: { id: opportunityId, userId: ctx.userId } }),
  ]);

  const rank = ranked.items.find((r) => r.opportunityId === opportunityId);
  const ev: CopilotEvidence[] = [
    evidence("analyst", "analyst", "Recommendation", analysis.executiveSummary.overallRecommendation, opportunityId),
    evidence("verification", "verification", "Confidence", verification.confidence.score, opportunityId),
  ];
  if (rank) ev.push(evidence("ranking", "ranking", "Rank score", rank.rankScore, opportunityId));

  const missing = verification.missingInformation;

  return {
    intent: "explain_opportunity",
    summary: sanitizeCopilotOutput(analysis.breakdown.whatIsThis),
    sections: [
      {
        heading: "Executive Summary",
        body: analysis.executiveSummary.recommendationReasoning,
        bullets: analysis.explainability.positiveSignals.slice(0, 5),
      },
      {
        heading: "Benefits & Risks",
        body: "From analyst engine grounded in repository data.",
        bullets: [
          ...analysis.breakdown.benefits.slice(0, 3).map((b) => `Benefit: ${b}`),
          ...analysis.explainability.riskFactors.slice(0, 3).map((r) => `Risk: ${r}`),
        ],
      },
      {
        heading: "Verification",
        body: primaryVerificationExplanation(verification),
        bullets: verification.warnings.slice(0, 3),
      },
      {
        heading: "Ranking",
        body: rank ? primaryRankReason(rank) : missingDataMessage("ranking for this opportunity"),
      },
      {
        heading: "Recommended Next Step",
        body: analysis.executiveSummary.nextBestAction,
      },
    ],
    recommendations: [
      {
        title: analysis.executiveSummary.recommendationLabel,
        reason: analysis.executiveSummary.recommendationReasoning,
        evidence: [
          `analyst completeness ${analysis.executiveSummary.analysisCompleteness}%`,
          `verification ${verification.confidence.score}%`,
        ],
        confidence: verification.confidence.score >= 70 ? "high" : verification.confidence.score >= 45 ? "medium" : "low",
        requiredEffort: opp.effortLevel,
        blockers: missing,
      },
    ],
    grounding: createGrounding(ev, ["analyst", "verification", "ranking"], missing),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["Compare with similar opportunities", "What documents are missing?"],
  };
}

export async function adviseProject(ctx: AuthContext, projectId: string): Promise<CopilotResponse> {
  await prisma.project.findFirstOrThrow({ where: { id: projectId, userId: ctx.userId } });
  const detail = await getProjectPlannerDetail(projectId);
  if (!detail) {
    return {
      intent: "project_advisor",
      summary: missingDataMessage("project detail"),
      sections: [],
      recommendations: [],
      grounding: createGrounding([], ["planner"], ["project not found"]),
      disclaimers: standardDisclaimers(),
      suggestedFollowUps: [],
    };
  }

  const ev = [evidence("planner", "planner", "Project", detail.project.name, projectId)];

  return {
    intent: "project_advisor",
    summary: `Project "${detail.project.name}" — ${detail.progress.healthLabel} (${detail.progress.overallHealth}% health).`,
    sections: [
      {
        heading: "Progress",
        body: `Task completion: ${detail.progress.taskCompletion}%. Document completion: ${detail.progress.documentCompletion}%.`,
      },
      {
        heading: "Risks",
        body: detail.openRisks ? `${detail.openRisks} open risks.` : "No open risks recorded.",
      },
      {
        heading: "Funding Gap",
        body: `Remaining gap: $${detail.gap.remainingGap.toLocaleString()}`,
      },
      {
        heading: "Outstanding Tasks",
        body: `${detail.outstandingTasks} tasks outstanding.`,
      },
    ],
    recommendations: [],
    grounding: createGrounding(ev, ["planner", "funding"]),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["What funding am I waiting for?", "Summarize this week"],
  };
}

export async function adviseConnectors(ctx: AuthContext): Promise<CopilotResponse> {
  const dash = await getIntegrationHubDashboard(ctx.userId, ctx.profileId);
  const failing = dash.connectors.filter((c) => c.status === "ERROR" || c.status === "DISABLED" || c.healthScore < 50);

  return {
    intent: "connector_advisor",
    summary: failing.length
      ? `${failing.length} connector(s) need attention.`
      : "All connectors appear healthy based on integration hub data.",
    sections: [
      {
        heading: "Connector Health",
        body: `${dash.connectors.length} total installations.`,
        bullets: dash.connectors.map((c) => `${c.name}: ${c.status} (health ${c.healthScore})`),
      },
    ],
    recommendations: failing.map((c) => ({
      title: `Review ${c.name}`,
      reason: `Status: ${c.status}`,
      evidence: [`connector ${c.id}`],
      confidence: "high" as const,
    })),
    grounding: createGrounding(
      failing.map((c) => evidence("connectors", "connectors", c.name, c.status, c.id)),
      ["connectors"],
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["Summarize today's activity"],
  };
}

export async function adviseFinancial(ctx: AuthContext): Promise<CopilotResponse> {
  const summary = await getFinancialSummaryForUser(ctx.userId);

  return {
    intent: "financial_advisor",
    summary: `${primaryFinancialExplanation(summary)} — explained from financial truth, not recalculated.`,
    sections: [
      {
        heading: "Financial Truth Summary",
        body: primaryFinancialExplanation(summary),
        bullets: [
          `Confirmed received: $${minorToDollars(summary.confirmedMoneyReceived).toLocaleString()}`,
          `Confirmed saved: $${minorToDollars(summary.confirmedMoneySaved).toLocaleString()}`,
          `Confirmed ROI: ${summary.confirmedRoiPercent ?? "N/A"}%`,
        ],
      },
      {
        heading: "Pending / Estimated",
        body: `${summary.estimatedRecordCount} estimated records.`,
        bullets: summary.warnings.slice(0, 5),
      },
    ],
    recommendations: [],
    grounding: createGrounding(
      [evidence("finance", "financial_truth", "Net benefit", Number(summary.confirmedNetBenefit))],
      ["financial_truth"],
      summary.missingInputs,
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["What is my highest ROI project?", "What funding am I waiting for?"],
  };
}

export async function adviseVerification(ctx: AuthContext, opportunityId: string): Promise<CopilotResponse> {
  await assertOpportunityOwned(ctx.userId, opportunityId);
  const summary = await getVerificationSummary(opportunityId, ctx.userId);

  return {
    intent: "verification_advisor",
    summary: primaryVerificationExplanation(summary),
    sections: [
      {
        heading: "Confidence",
        body: `Score: ${summary.confidence.score} — band: ${summary.confidence.band}`,
      },
      {
        heading: "Evidence",
        body: `${summary.officialEvidenceCount} official, ${summary.independentEvidenceCount} independent evidence records. ${summary.conflicts.length} conflicts.`,
      },
      {
        heading: "Missing Information",
        body: summary.missingInformation.length ? "The following claims lack evidence:" : "No missing material claims.",
        bullets: summary.missingInformation,
      },
    ],
    recommendations: [],
    grounding: createGrounding(
      [evidence("verification", "verification", "Confidence", summary.confidence.score, opportunityId)],
      ["verification"],
      summary.missingInformation,
      summary.confidence.score < 50 ? ["Low verification confidence — confirm with primary source"] : [],
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["Explain this opportunity"],
  };
}

export async function narrateTimeline(
  ctx: AuthContext,
  period: "today" | "yesterday" | "week" | "month" = "today",
): Promise<CopilotResponse> {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);
  if (period === "today") start.setHours(0, 0, 0, 0);
  else if (period === "yesterday") {
    start.setDate(start.getDate() - 1);
    start.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() - 1);
    end.setHours(23, 59, 59, 999);
  } else if (period === "week") start.setDate(start.getDate() - 7);
  else start.setMonth(start.getMonth() - 1);

  const { items } = await searchTimelineEvents(ctx.userId, { from: start, to: end }, { limit: 30 });

  return {
    intent: "timeline_narrator",
    summary: `${items.length} activity events for ${period}.`,
    sections: [
      {
        heading: `Activity — ${period}`,
        body: items.length ? "Highlights from canonical timeline:" : missingDataMessage(`timeline events for ${period}`),
        bullets: items.slice(0, 10).map((e) => `${e.title} (${e.eventType})`),
      },
    ],
    recommendations: [],
    grounding: createGrounding(
      items.slice(0, 5).map((e) => evidence("timeline", "timeline", e.title, e.eventType, e.id)),
      ["timeline"],
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["What should I work on today?"],
  };
}

export async function assistSearch(ctx: AuthContext, cmd: ParsedCommand): Promise<CopilotResponse> {
  const filters: DiscoverySearchFilters = {
    q: cmd.params.queryText ?? cmd.raw,
    minValue: cmd.params.minValue,
    categories: cmd.params.category ? [cmd.params.category as OpportunityCategory] : undefined,
  };

  const results = await discoverySearch(filters, ctx.profileId);

  return {
    intent: "search_assistant",
    summary: `Found ${results.total} opportunities via canonical discovery search.`,
    sections: [
      {
        heading: "Search Results",
        body: "Results from discovery search engine — not LootLord's own index.",
        bullets: results.items.slice(0, 10).map((o) => `${o.title} — $${o.estimatedValue.toLocaleString()}`),
      },
    ],
    recommendations: results.items.slice(0, 3).map((o) => ({
      title: o.title,
      reason: `Matches search: ${cmd.raw}`,
      evidence: [`opportunity ${o.id}`],
      confidence: "medium" as const,
    })),
    grounding: createGrounding(
      results.items.slice(0, 3).map((o) => evidence("discovery", "saved_search", o.title, o.estimatedValue, o.id)),
      ["saved_search", "ranking"],
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["Explain top result", "Save this search"],
  };
}

export async function assistWorkflow(ctx: AuthContext, opportunityId?: string): Promise<CopilotResponse> {
  if (!opportunityId) {
    return {
      intent: "workflow_assistant",
      summary: "Specify an opportunity to get workflow recommendations.",
      sections: [{ heading: "Next Steps", body: missingDataMessage("opportunity context") }],
      recommendations: [],
      grounding: createGrounding([], ["workflow"], ["opportunityId"]),
      disclaimers: standardDisclaimers(),
      suggestedFollowUps: ["What should I work on today?"],
    };
  }

  await assertOpportunityOwned(ctx.userId, opportunityId);
  const opp = await prisma.opportunity.findFirstOrThrow({
    where: { id: opportunityId, userId: ctx.userId },
    include: { savedLoot: true, checklistItems: true, requiredDocuments: true },
  });

  const missingDocs = opp.requiredDocuments.filter((d) => !d.isCollected);
  const pendingChecklist = opp.checklistItems.filter((c) => !c.isCompleted);

  return {
    intent: "workflow_assistant",
    summary: `Workflow recommendations for "${opp.title}" — state is not changed automatically.`,
    sections: [
      { heading: "Pipeline Stage", body: `Current status: ${opp.savedLoot?.status ?? "NEW"}` },
      {
        heading: "Missing Documents",
        body: missingDocs.length ? `${missingDocs.length} documents not collected.` : "All required documents collected.",
        bullets: missingDocs.map((d) => d.name),
      },
      {
        heading: "Checklist",
        body: `${pendingChecklist.length} checklist items remaining.`,
        bullets: pendingChecklist.slice(0, 5).map((c) => c.title),
      },
    ],
    recommendations: [
      ...(missingDocs.length
        ? [{ title: "Collect missing documents", reason: "Required for application", evidence: missingDocs.map((d) => d.name), confidence: "high" as const }]
        : []),
      ...(pendingChecklist[0]
        ? [{ title: pendingChecklist[0]!.title, reason: "Next checklist item", evidence: ["checklist"], confidence: "medium" as const }]
        : []),
    ],
    grounding: createGrounding(
      [evidence("workflow", "workflow", "Status", opp.savedLoot?.status ?? "NEW", opportunityId)],
      ["workflow", "vault"],
      missingDocs.map((d) => d.name),
    ),
    disclaimers: [...standardDisclaimers(), "LootLord does not change workflow state automatically."],
    suggestedFollowUps: ["Explain this opportunity"],
  };
}

export async function adviseMissingDocuments(ctx: AuthContext): Promise<CopilotResponse> {
  const vault = await getVaultDashboard(ctx.profileId ?? undefined);

  return {
    intent: "missing_documents",
    summary: `${vault.expirationAlerts.length} documents with expiration alerts.`,
    sections: [
      {
        heading: "Vault Status",
        body: `${vault.documentCount} documents tracked.`,
        bullets: vault.expirationAlerts.slice(0, 10).map((d) => `${d.title} — expires in ${d.daysUntilExpiry} days`),
      },
    ],
    recommendations: [],
    grounding: createGrounding(
      vault.expirationAlerts.slice(0, 3).map((d) => evidence("vault", "vault", d.title, d.daysUntilExpiry, d.documentId)),
      ["vault"],
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["What projects need attention?"],
  };
}

export async function compareOpportunities(ctx: AuthContext, ids: string[]): Promise<CopilotResponse> {
  for (const id of ids) await assertOpportunityOwned(ctx.userId, id);
  const comparison = await compareOpportunityIds(ids);

  return {
    intent: "compare_opportunities",
    summary: comparison.summary,
    sections: [
      {
        heading: "Comparison",
        body: comparison.recommendation,
        bullets: comparison.tradeoffs.flatMap((t) => [
          `${t.title} strengths: ${t.strengths.join(", ") || "none"}`,
          `${t.title} weaknesses: ${t.weaknesses.join(", ") || "none"}`,
        ]),
      },
    ],
    recommendations: [],
    grounding: createGrounding(
      ids.map((id) => evidence("analyst", "analyst", "Compared", id, id)),
      ["analyst", "ranking"],
    ),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["Explain top pick"],
  };
}

export function buildHelpResponse(): CopilotResponse {
  return {
    intent: "general_help",
    summary: "I'm LootLord — your executive intelligence layer. I orchestrate canonical systems and never invent data.",
    sections: [
      {
        heading: "Try asking",
        body: "Natural language commands grounded in your repository:",
        bullets: [
          "What should I work on today?",
          "What should my construction company apply for this month?",
          "Which rebates apply to this project?",
          "Find grants over $50,000",
          "Show expiring rebates",
          "Explain this opportunity",
          "Which connector is failing?",
          "Summarize today's activity",
        ],
      },
    ],
    recommendations: [],
    grounding: createGrounding([evidence("copilot", "copilot", "Help", "lootlord-v1")], ["copilot"]),
    disclaimers: standardDisclaimers(),
    suggestedFollowUps: ["What should I work on today?"],
  };
}

export async function adviseBusinessWealth(ctx: AuthContext): Promise<CopilotResponse> {
  const dash = await getBusinessWealthDashboard(ctx.userId, ctx.profileId);

  const ev: CopilotEvidence[] = [
    evidence("business", "business_wealth", "Estimated potential", dash.moneyAvailable.estimatedPotential),
    evidence("business", "business_wealth", "Top opportunities", dash.topOpportunities.length),
    evidence("business", "vendors", "Preferred vendors", dash.vendors.preferredCount),
  ];

  const rebateCandidates = dash.rebatesAndIncentives.slice(0, 5);

  return {
    intent: "business_wealth_advisor",
    summary: dash.topOpportunities[0]
      ? `Top business action: review "${dash.topOpportunities[0].title}" (rank ${dash.topOpportunities[0].rankScore}). Recommendations come from canonical business wealth data only.`
      : missingDataMessage("business wealth opportunities — add grants, rebates, or bids to your pipeline"),
    sections: [
      {
        heading: "What to Apply For",
        body: "Ranked with BUSINESS_WEALTH context and explainable business signals.",
        bullets: dash.topOpportunities.slice(0, 5).map(
          (o) => `${o.title} — $${o.estimatedValue.toLocaleString()} (rank ${o.rankScore})`,
        ),
      },
      {
        heading: "Rebates & Incentives",
        body: rebateCandidates.length ? "Construction and supplier incentives from your pipeline." : missingDataMessage("rebates"),
        bullets: rebateCandidates.map((o) => `${o.title} — ${o.reason}`),
      },
      {
        heading: "Supplier Promotions",
        body: dash.supplierPromotions.length ? `${dash.supplierPromotions.length} active promotions tracked.` : "No supplier promotions recorded.",
        bullets: dash.supplierPromotions.slice(0, 5).map((p) => `${p.title}${p.expiresAt ? ` — expires ${p.expiresAt.toLocaleDateString()}` : ""}`),
      },
      {
        heading: "Equipment & Fleet",
        body: "Deals from your opportunity repository.",
        bullets: [
          ...dash.equipmentDeals.slice(0, 3).map((o) => `Equipment: ${o.title}`),
          ...dash.fleetSavings.slice(0, 2).map((o) => `Fleet: ${o.title}`),
        ],
      },
      {
        heading: "Opportunity Bundles",
        body: dash.bundles.length ? "Stacked funding and rebate combinations." : "Create bundles to see combined ROI.",
        bullets: dash.bundles.map((b) => `${b.name} — ${b.items.length} items, $${b.totalSavingsEstimate.toLocaleString()} est.`),
      },
    ],
    recommendations: dash.topOpportunities.slice(0, 3).map((o) => ({
      title: o.title,
      reason: o.reason,
      evidence: [`business-wealth rank ${o.rankScore}`, `category ${o.category}`],
      confidence: o.rankScore >= 70 ? "high" as const : o.rankScore >= 45 ? "medium" as const : "low" as const,
      expectedBenefit: `$${o.estimatedValue.toLocaleString()} estimated value`,
    })),
    grounding: createGrounding(ev, ["business_wealth", "ranking", "vendors"]),
    disclaimers: [
      ...standardDisclaimers(),
      "LootFinder does not auto-submit bids or applications. Verify eligibility with primary sources.",
    ],
    suggestedFollowUps: [
      "Which rebates apply to this project?",
      "What funding am I missing?",
      "Show expiring rebates",
    ],
  };
}
