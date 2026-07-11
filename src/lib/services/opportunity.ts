import { prisma } from "@/lib/prisma";
import { forbidden } from "@/lib/auth/scoping";
import { calculateLootScore } from "@/lib/scoring";
import { detectRiskFlags, calculateOverallRiskLevel, isLikelyScam } from "@/lib/risk";
import { generateActionPlan, opportunityToScoringInput, opportunityToRiskInput } from "@/lib/actions/plan";
import { getActiveProfileForMatching } from "@/lib/services/profile";
import {
  calculateProfileMatch,
  opportunityToMatchingInput,
  type ProfileMatchResult,
} from "@/lib/matching";
import type { OpportunityFormData } from "@/lib/validations";
import type { PipelineStage } from "@/generated/prisma/client";
import { EFFORT_TIME_MINUTES } from "@/lib/command-center/constants";
import { recordTimelineEvent } from "@/lib/services/timeline";
import { seedChecklistForOpportunity } from "@/lib/services/checklist";
import { recordInteraction } from "@/lib/services/intelligence";
import {
  scheduleDeadlineReminders,
  generateStageFollowUps,
  runRulesForOpportunity,
} from "@/lib/services/automation";
import { refreshSourceMetrics } from "@/lib/services/source-intelligence";
import { publishNotification } from "@/lib/notifications";

async function getProfileForScoring(userId: string) {
  return getActiveProfileForMatching(userId);
}

export async function processOpportunity(data: OpportunityFormData, userId: string) {
  const deadline = data.deadline ? new Date(data.deadline) : null;

  const oppData = {
    title: data.title,
    category: data.category,
    summary: data.summary,
    estimatedValue: data.estimatedValue,
    effortLevel: data.effortLevel,
    deadline,
    locationLimits: data.locationLimits ?? "",
    eligibility: data.eligibility ?? "",
    sourceUrl: data.sourceUrl || null,
    recommendedAction: data.recommendedAction ?? "",
    competitionLevel: data.competitionLevel ?? 5,
    paperworkBurden: data.paperworkBurden ?? 5,
    contractBurden: data.contractBurden ?? 3,
    upfrontCost: data.upfrontCost ?? 0,
    scamRisk: data.scamRisk ?? 2,
    repeatability: data.repeatability ?? 5,
    isOfficialSource: data.isOfficialSource ?? true,
    hasVerifiedOrg: data.hasVerifiedOrg ?? true,
    requiresUpfrontFee: data.requiresUpfrontFee ?? false,
    hasVagueTerms: data.hasVagueTerms ?? false,
    requiresSensitiveInfo: data.requiresSensitiveInfo ?? false,
    hasHiddenSubscription: data.hasHiddenSubscription ?? false,
    hasLongContract: data.hasLongContract ?? false,
    requiresPersonalGuarantee: data.requiresPersonalGuarantee ?? false,
    predatoryApr: data.predatoryApr ?? false,
    fakeGrantLanguage: data.fakeGrantLanguage ?? false,
    sourceId: data.sourceId || null,
  };

  const profile = await getProfileForScoring(userId);
  const scoreBreakdown = calculateLootScore(
    opportunityToScoringInput({
      ...oppData,
      title: data.title,
      summary: data.summary,
      requiresUpfrontFee: data.requiresUpfrontFee,
      hasVagueTerms: data.hasVagueTerms,
      requiresSensitiveInfo: data.requiresSensitiveInfo,
      hasHiddenSubscription: data.hasHiddenSubscription,
      hasLongContract: data.hasLongContract,
      requiresPersonalGuarantee: data.requiresPersonalGuarantee,
      predatoryApr: data.predatoryApr,
      fakeGrantLanguage: data.fakeGrantLanguage,
    }),
    profile
  );
  const riskFlags = detectRiskFlags(opportunityToRiskInput({ ...oppData, title: data.title, summary: data.summary }));
  const riskLevel = calculateOverallRiskLevel(riskFlags);
  const actionSteps = generateActionPlan({
    category: data.category,
    effortLevel: data.effortLevel,
    eligibility: data.eligibility ?? "",
    deadline,
    requiresUpfrontFee: data.requiresUpfrontFee ?? false,
  });

  const opportunity = await prisma.opportunity.create({
    data: {
      ...oppData,
      userId,
      riskLevel,
      score: {
        create: {
          totalScore: scoreBreakdown.totalScore,
          valueScore: scoreBreakdown.valueScore,
          easeScore: scoreBreakdown.easeScore,
          legitimacyScore: scoreBreakdown.legitimacyScore,
          urgencyScore: scoreBreakdown.urgencyScore,
          matchScore: scoreBreakdown.matchScore,
          locationScore: scoreBreakdown.locationScore,
          businessRelevanceScore: scoreBreakdown.businessRelevanceScore,
          competitionScore: scoreBreakdown.competitionScore,
          paperworkScore: scoreBreakdown.paperworkScore,
          burdenScore: scoreBreakdown.burdenScore,
          upfrontScore: scoreBreakdown.upfrontScore,
          scamScore: scoreBreakdown.scamScore,
          repeatScore: scoreBreakdown.repeatScore,
          riskPenaltyTotal: scoreBreakdown.riskPenaltyTotal,
          scoreBand: scoreBreakdown.scoreBand,
          recommendedAction: scoreBreakdown.recommendedAction,
          explanation: scoreBreakdown.explanation,
          assumptions: JSON.stringify(scoreBreakdown.assumptions),
          missingData: JSON.stringify(scoreBreakdown.missingData),
          auditData: JSON.stringify(scoreBreakdown.audit),
        },
      },
      riskFlags: {
        create: riskFlags.map((f) => ({
          type: f.type,
          severity: f.severity,
          explanation: f.explanation,
        })),
      },
      actionSteps: {
        create: actionSteps.map((s) => ({
          order: s.order,
          title: s.title,
          description: s.description,
          isMinimalPath: s.isMinimalPath,
        })),
      },
      savedLoot: {
        create: {
          userId,
          status: isLikelyScam(riskFlags) ? "ARCHIVED" : "NEW",
        },
      },
      estimatedTimeMinutes: EFFORT_TIME_MINUTES[data.effortLevel] ?? 60,
    },
    include: {
      score: true,
      riskFlags: true,
      actionSteps: true,
      savedLoot: true,
      source: true,
    },
  });

  await recordTimelineEvent(opportunity.id, "CREATED", `Opportunity created: ${opportunity.title}`, {
    score: scoreBreakdown.totalScore,
    category: data.category,
  });
  await seedChecklistForOpportunity(opportunity.id);

  if (scoreBreakdown.totalScore >= 75 && scoreBreakdown.recommendedAction !== "ignore") {
    await publishNotification({
      userId,
      type: "OPPORTUNITY_DISCOVERED",
      category: "OPPORTUNITY",
      priority: "HIGH",
      title: `Hot loot found: ${opportunity.title}`,
      message: `Scored ${scoreBreakdown.totalScore}/100 — ${scoreBreakdown.explanation}`,
      source: { type: "OPPORTUNITY", id: opportunity.id },
      action: { label: "View opportunity", url: `/opportunities/${opportunity.id}` },
      dedupe: { key: `opportunity-high-score:${opportunity.id}` },
      opportunityId: opportunity.id,
    });
  }

  if (deadline) {
    const daysUntil = (deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (daysUntil > 0 && daysUntil <= 7) {
      await publishNotification({
        userId,
        type: "DEADLINE_APPROACHING",
        category: "DEADLINE",
        priority: "HIGH",
        title: `Deadline soon: ${opportunity.title}`,
        message: `Only ${Math.ceil(daysUntil)} days left to act.`,
        source: { type: "OPPORTUNITY", id: opportunity.id },
        action: { label: "View opportunity", url: `/opportunities/${opportunity.id}` },
        dedupe: { key: `deadline:${opportunity.id}:7d` },
        opportunityId: opportunity.id,
      });
    }
  }

  await scheduleDeadlineReminders(opportunity.id, userId);
  await runRulesForOpportunity(opportunity.id, userId);
  if (opportunity.sourceId) {
    await refreshSourceMetrics(opportunity.sourceId);
  }

  return opportunity;
}

export async function getOpportunities(
  userId: string,
  filters?: { status?: PipelineStage; minScore?: number },
) {
  return prisma.opportunity.findMany({
    where: {
      userId,
      ...(filters?.minScore
        ? { score: { totalScore: { gte: filters.minScore } } }
        : {}),
      ...(filters?.status ? { savedLoot: { status: filters.status } } : {}),
    },
    include: {
      score: true,
      riskFlags: true,
      savedLoot: true,
      source: true,
    },
    orderBy: { score: { totalScore: "desc" } },
  });
}

export type OpportunityWithMatch = Awaited<ReturnType<typeof getOpportunities>>[number] & {
  profileMatch?: ProfileMatchResult;
};

export async function getOpportunitiesWithMatches(
  userId: string,
  filters?: {
    status?: PipelineStage;
    minScore?: number;
  },
): Promise<OpportunityWithMatch[]> {
  const [opportunities, profile] = await Promise.all([
    getOpportunities(userId, filters),
    getActiveProfileForMatching(userId),
  ]);

  const withMatches = opportunities.map((opp) => {
    if (!profile) return { ...opp, profileMatch: undefined };
    const profileMatch = calculateProfileMatch(
      profile,
      opportunityToMatchingInput({
        title: opp.title,
        category: opp.category,
        summary: opp.summary,
        estimatedValue: opp.estimatedValue,
        effortLevel: opp.effortLevel,
        locationLimits: opp.locationLimits,
        eligibility: opp.eligibility,
        paperworkBurden: opp.paperworkBurden,
        contractBurden: opp.contractBurden,
        scamRisk: opp.scamRisk,
        riskLevel: opp.riskLevel,
        upfrontCost: opp.upfrontCost,
      })
    );
    return { ...opp, profileMatch };
  });

  return withMatches.sort((a, b) => {
    const matchA = a.profileMatch?.matchScore ?? 0;
    const matchB = b.profileMatch?.matchScore ?? 0;
    if (matchB !== matchA) return matchB - matchA;
    return (b.score?.totalScore ?? 0) - (a.score?.totalScore ?? 0);
  });
}

export async function getOpportunityMatch(
  opportunityId: string,
  userId: string,
): Promise<ProfileMatchResult | undefined> {
  const [opp, profile] = await Promise.all([
    prisma.opportunity.findFirst({ where: { id: opportunityId, userId } }),
    getActiveProfileForMatching(userId),
  ]);
  if (!opp || !profile) return undefined;
  return calculateProfileMatch(profile, opportunityToMatchingInput(opp));
}

export async function getOpportunityById(id: string, userId: string) {
  return prisma.opportunity.findFirst({
    where: { id, userId },
    include: {
      score: true,
      riskFlags: true,
      actionSteps: { orderBy: { order: "asc" } },
      savedLoot: true,
      source: true,
      timelineEvents: { orderBy: { createdAt: "desc" } },
      reminders: { orderBy: { dueAt: "asc" } },
      checklistItems: { orderBy: { order: "asc" } },
      notes: { orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }] },
      attachments: { orderBy: { createdAt: "desc" } },
      tags: true,
      requiredDocuments: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function updatePipelineStage(
  opportunityId: string,
  status: PipelineStage,
  userId: string,
  note?: string,
) {
  const owned = await prisma.opportunity.findFirst({
    where: { id: opportunityId, userId },
    select: { id: true },
  });
  if (!owned) forbidden();

  const existing = await prisma.savedLoot.findUnique({ where: { opportunityId } });
  const from = existing?.status ?? "NEW";

  const savedLoot = await prisma.savedLoot.upsert({
    where: { opportunityId },
    create: { opportunityId, userId, status },
    update: { status },
  });

  await recordTimelineEvent(
    opportunityId,
    status === "WON" ? "WON" : status === "ARCHIVED" ? "ARCHIVED" : "STATUS_CHANGED",
    note ?? `Status changed from ${from} to ${status}`,
    { from, to: status }
  );

  if (status === "APPLYING") {
    await recordTimelineEvent(opportunityId, "APPLICATION_SUBMITTED", "Moved to applying stage");
    await recordInteraction("APPLICATION_STARTED", { opportunityId });
  }
  if (status === "WON") {
    await recordInteraction("WON", { opportunityId });
  }
  if (status === "LOST") {
    await recordInteraction("LOST", { opportunityId });
  }
  if (status === "INTERESTED" || status === "RESEARCHING") {
    await recordInteraction("SAVED", { opportunityId });
  }
  if (status === "ARCHIVED") {
    await recordInteraction("DISMISSED", { opportunityId });
  }

  await generateStageFollowUps(opportunityId, status, userId);
  await runRulesForOpportunity(opportunityId, userId);

  return savedLoot;
}

/** @deprecated use updatePipelineStage */
export async function updateSavedLootStatus(
  opportunityId: string,
  status: PipelineStage,
  userId: string,
) {
  return updatePipelineStage(opportunityId, status, userId);
}

export async function getAlerts(userId: string) {
  const { listNotifications } = await import("@/lib/notifications");
  const { items } = await listNotifications({
    userId,
    category: ["OPPORTUNITY", "DEADLINE"],
    limit: 50,
  });
  return items;
}

export async function markAlertRead(userId: string, id: string) {
  const { markNotificationRead } = await import("@/lib/notifications");
  const notification = await prisma.notification.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (notification) {
    return markNotificationRead(userId, id);
  }
  return markNotificationRead(userId, `alert-${id}`);
}

export async function getDashboardStats(userId: string) {
  const [total, highScore, scams, pending] = await Promise.all([
    prisma.opportunity.count({ where: { userId } }),
    prisma.opportunity.count({ where: { userId, score: { totalScore: { gte: 75 } } } }),
    prisma.savedLoot.count({ where: { userId, status: "ARCHIVED" } }),
    prisma.savedLoot.count({
      where: { userId, status: { in: ["APPLYING", "RESEARCHING", "INTERESTED"] } },
    }),
  ]);
  return { total, highScore, scams, pending };
}

export async function getSources() {
  return prisma.source.findMany({ orderBy: { name: "asc" } });
}

export async function importOpportunities(opportunities: OpportunityFormData[], userId: string) {
  const results = [];
  for (const opp of opportunities) {
    results.push(await processOpportunity(opp, userId));
  }
  return results;
}
