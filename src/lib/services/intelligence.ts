import { prisma } from "@/lib/prisma";
import { resolveUserId } from "@/lib/auth/scoping";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import type {
  FeedbackRating,
  GoalType,
  InteractionType,
  OutcomeType,
  OpportunityCategory,
} from "@/generated/prisma/client";
import {
  applyInteractionToPreferences,
  calculateAdaptiveBoost,
  calculateSuccessMetrics,
  buildDashboardInsights,
  computeGoalProgress,
  explainFeedbackImpact,
  summarizeFeedbackByCategory,
  getTopWeighted,
  buildLearningExport,
  parseLearningImport,
  resetPreferences,
  resetSettings,
  mergeImportedPreferences,
  isSignalDisabled,
  parseSettingsFromDb,
  parsePreferencesFromDb,
  preferencesToDb,
  settingsToDb,
  type InteractionSignal,
  type LearnedPreferencesData,
  type IntelligenceSettingsData,
  type IntelligenceDashboard,
  type OpportunityForRanking,
  type AdaptiveRankingResult,
  type GoalProgress,
} from "@/lib/intelligence";
import { rankForUser } from "@/lib/ranking";
import type { RankableOpportunityInput } from "@/lib/ranking";
import { DEFAULT_GOAL_TARGETS } from "@/lib/intelligence/goals";
import { CATEGORY_LABELS } from "@/lib/constants";

async function getUserOpportunityIds(userId: string): Promise<string[]> {
  const rows = await prisma.opportunity.findMany({ where: { userId }, select: { id: true } });
  return rows.map((r) => r.id);
}

function opportunityIdScope(oppIds: string[]) {
  return oppIds.length ? { opportunityId: { in: oppIds } } : { opportunityId: "__none__" };
}

async function ensureDefaults() {
  const userId = await resolveUserId();
  const [settings, prefs] = await Promise.all([
    prisma.intelligenceSettings.findUnique({ where: { userId } }),
    prisma.learnedPreferences.findUnique({ where: { userId } }),
  ]);
  if (!settings) {
    await prisma.intelligenceSettings.create({ data: { userId } });
  }
  if (!prefs) {
    await prisma.learnedPreferences.create({ data: { userId } });
  }
}

export async function getIntelligenceSettings(): Promise<IntelligenceSettingsData> {
  await ensureDefaults();
  const userId = await resolveUserId();
  const row = await prisma.intelligenceSettings.findUniqueOrThrow({ where: { userId } });
  return parseSettingsFromDb(row);
}

export async function getLearnedPreferences(): Promise<LearnedPreferencesData> {
  await ensureDefaults();
  const userId = await resolveUserId();
  const row = await prisma.learnedPreferences.findUniqueOrThrow({ where: { userId } });
  return parsePreferencesFromDb(row);
}

export async function updateIntelligenceSettings(
  updates: Partial<IntelligenceSettingsData>
): Promise<IntelligenceSettingsData> {
  await ensureDefaults();
  const userId = await resolveUserId();
  const current = await getIntelligenceSettings();
  const merged = { ...current, ...updates };
  await prisma.intelligenceSettings.update({
    where: { userId },
    data: settingsToDb(merged),
  });
  return merged;
}

async function savePreferences(prefs: LearnedPreferencesData) {
  const userId = await resolveUserId();
  await prisma.learnedPreferences.update({
    where: { userId },
    data: preferencesToDb(prefs),
  });
}

export async function getIntelligenceContext() {
  const userId = await resolveUserId();
  const oppIds = await getUserOpportunityIds(userId);
  const oppScope = opportunityIdScope(oppIds);

  const [settings, prefs, outcomes, feedbackRows, interactions] = await Promise.all([
    getIntelligenceSettings(),
    getLearnedPreferences(),
    prisma.opportunityOutcome.findMany({
      where: oppScope,
      include: { opportunity: { include: { source: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.recommendationFeedback.findMany({
      where: oppScope,
      include: { opportunity: true },
    }),
    prisma.interactionEvent.findMany({ where: oppScope, orderBy: { createdAt: "desc" }, take: 500 }),
  ]);

  const outcomeHistory = outcomes.map((o) => ({
    category: o.opportunity.category,
    sourceId: o.opportunity.sourceId,
    outcome: o.outcome,
    valueCaptured: o.valueCaptured,
  }));

  const feedbackSummary = summarizeFeedbackByCategory(
    feedbackRows.map((f) => ({ category: f.opportunity.category, rating: f.rating as never }))
  );

  return { settings, prefs, outcomeHistory, feedbackSummary, interactions, outcomes, feedbackRows };
}

export async function rankOpportunity(
  opp: OpportunityForRanking
): Promise<AdaptiveRankingResult> {
  const { settings, prefs, outcomeHistory, feedbackSummary } = await getIntelligenceContext();
  return calculateAdaptiveBoost(opp, prefs, settings, outcomeHistory, feedbackSummary);
}

export async function enrichWithIntelligence<T extends {
  id: string;
  category: OpportunityCategory;
  estimatedValue: number;
  effortLevel: string;
  paperworkBurden: number;
  contractBurden: number;
  locationLimits: string;
  sourceId: string | null;
  source?: { name: string } | null;
  score?: { totalScore: number } | null;
  profileMatch?: { matchScore: number };
}>(items: T[]): Promise<(T & { intelligenceScore: number; intelligenceBoost: number; intelligenceExplanation?: AdaptiveRankingResult["explanation"] })[]> {
  const { settings, prefs, outcomeHistory, feedbackSummary } = await getIntelligenceContext();

  const enriched = items.map((opp) => {
    const ranking = calculateAdaptiveBoost(
      {
        id: opp.id,
        category: opp.category,
        estimatedValue: opp.estimatedValue,
        effortLevel: opp.effortLevel as OpportunityForRanking["effortLevel"],
        paperworkBurden: opp.paperworkBurden,
        contractBurden: opp.contractBurden,
        locationLimits: opp.locationLimits,
        sourceId: opp.sourceId,
        sourceName: opp.source?.name,
        lootScore: opp.score?.totalScore ?? 0,
        matchScore: opp.profileMatch?.matchScore ?? 0,
        deadline: null,
      },
      prefs,
      settings,
      outcomeHistory,
      feedbackSummary
    );
    return {
      ...opp,
      intelligenceScore: ranking.intelligenceScore,
      intelligenceBoost: ranking.boost,
      intelligenceExplanation: ranking.explanation,
    };
  });

  const rankable: RankableOpportunityInput[] = enriched.map((opp) => ({
    id: opp.id,
    title: opp.id,
    category: opp.category,
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    deadline: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    lootScore: opp.score?.totalScore ?? 0,
    matchScore: opp.profileMatch?.matchScore ?? 0,
    userPreferenceScore: opp.intelligenceScore,
    isExcludedCategory: settings.excludedCategories.includes(opp.category),
    isExcludedSource: opp.sourceId ? settings.excludedSourceIds.includes(opp.sourceId) : false,
  }));

  const ranked = rankForUser({
    userId: "intelligence-enrich",
    opportunities: rankable,
    options: { context: "DASHBOARD" },
  });
  const order = new Map(ranked.map((r, i) => [r.opportunityId, i]));

  return [...enriched].sort(
    (a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999),
  );
}

export interface RecordInteractionOptions {
  opportunityId?: string;
  metadata?: Record<string, unknown>;
}

export async function recordInteraction(
  type: InteractionType,
  options: RecordInteractionOptions = {}
) {
  const settings = await getIntelligenceSettings();
  const signal = type as InteractionSignal;
  if (!settings.learningEnabled || settings.learningPaused || isSignalDisabled(signal, settings)) {
    return null;
  }

  let ctx = options.metadata ?? {};
  if (options.opportunityId) {
    const opp = await prisma.opportunity.findUnique({
      where: { id: options.opportunityId },
      include: { source: true },
    });
    if (opp) {
      if (settings.excludedCategories.includes(opp.category)) return null;
      if (opp.sourceId && settings.excludedSourceIds.includes(opp.sourceId)) return null;

      ctx = {
        category: opp.category,
        sourceId: opp.sourceId,
        sourceName: opp.source?.name,
        estimatedValue: opp.estimatedValue,
        effortLevel: opp.effortLevel,
        paperworkBurden: opp.paperworkBurden,
        contractBurden: opp.contractBurden,
        locationLimits: opp.locationLimits,
        ...options.metadata,
      };
    }
  }

  const event = await prisma.interactionEvent.create({
    data: {
      type,
      opportunityId: options.opportunityId ?? null,
      metadata: JSON.stringify(ctx),
    },
  });

  const prefs = await getLearnedPreferences();
  const updated = applyInteractionToPreferences(prefs, signal, ctx);
  await savePreferences(updated);

  return event;
}

export async function recordOutcome(
  opportunityId: string,
  outcome: OutcomeType,
  data: {
    customLabel?: string;
    valueCaptured?: number;
    timeInvestedMinutes?: number;
    notes?: string;
  } = {}
) {
  const record = await prisma.opportunityOutcome.create({
    data: {
      opportunityId,
      outcome,
      customLabel: data.customLabel,
      valueCaptured: data.valueCaptured,
      timeInvestedMinutes: data.timeInvestedMinutes,
      notes: data.notes ?? "",
    },
  });

  const signalMap: Partial<Record<OutcomeType, InteractionType>> = {
    APPROVED: "WON",
    COMPLETED: "APPLICATION_COMPLETED",
    REDEEMED: "WON",
    PURCHASED: "WON",
    DENIED: "LOST",
    IGNORED: "IGNORED",
  };
  const signal = signalMap[outcome];
  if (signal) {
    await recordInteraction(signal, { opportunityId, metadata: { outcome } });
  }

  const userId = await resolveUserId();
  await refreshGoalProgress(userId);

  if (data.valueCaptured && data.valueCaptured > 0) {
    const { syncFromOpportunityOutcome } = await import("./wealth");
    await syncFromOpportunityOutcome(opportunityId).catch(() => {});
  }

  return record;
}

export async function submitRecommendationFeedback(
  opportunityId: string,
  rating: FeedbackRating,
  explanation = ""
) {
  const feedback = await prisma.recommendationFeedback.create({
    data: { opportunityId, rating, explanation },
  });

  await recordInteraction("FEEDBACK_GIVEN", {
    opportunityId,
    metadata: { feedbackRating: rating },
  });

  return {
    feedback,
    impactExplanation: explainFeedbackImpact(rating as never),
  };
}

export async function getIntelligenceDashboard(): Promise<IntelligenceDashboard> {
  const ctx = await getIntelligenceContext();
  const { settings, prefs, outcomes, interactions, feedbackRows } = ctx;

  const outcomeRecords = outcomes.map((o) => ({
    outcome: o.outcome,
    valueCaptured: o.valueCaptured,
    timeInvestedMinutes: o.timeInvestedMinutes,
    createdAt: o.createdAt,
    category: o.opportunity.category,
    sourceId: o.opportunity.sourceId,
    sourceName: o.opportunity.source?.name,
    paperworkBurden: o.opportunity.paperworkBurden,
  }));

  const interactionRecords = interactions.map((i) => ({
    type: i.type,
    createdAt: i.createdAt,
    opportunityId: i.opportunityId,
  }));

  const metrics = calculateSuccessMetrics(outcomeRecords, interactionRecords);
  const allCategories = Object.keys(CATEGORY_LABELS);
  const { recentTrends, overlookedAreas } = buildDashboardInsights(metrics, prefs, allCategories);

  const topCategories = getTopWeighted(prefs.favoriteCategories, 5).map((c) => ({
    category: c.key,
    score: Math.round(c.weight * 100),
    wins: outcomeRecords.filter(
      (o) => o.category === c.key && ["APPROVED", "COMPLETED", "REDEEMED", "PURCHASED"].includes(o.outcome)
    ).length,
  }));

  const topSources = getTopWeighted(prefs.favoriteSources, 5).map((s) => {
    const sourceOutcomes = outcomeRecords.filter((o) => o.sourceId === s.key);
    return {
      sourceId: s.key,
      name: sourceOutcomes[0]?.sourceName ?? s.key,
      score: Math.round(s.weight * 100),
      wins: sourceOutcomes.filter((o) =>
        ["APPROVED", "COMPLETED", "REDEEMED", "PURCHASED"].includes(o.outcome)
      ).length,
    };
  });

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const monthlyOutcomes = outcomeRecords.filter((o) => o.createdAt >= monthStart);
  const averageMonthlyValue =
    monthlyOutcomes.length > 0
      ? Math.round(
          monthlyOutcomes.reduce((s, o) => s + (o.valueCaptured ?? 0), 0) / monthlyOutcomes.length
        )
      : 0;

  const [completedOpportunities, pendingOpportunities] = await Promise.all([
    prisma.savedLoot.count({ where: { status: "WON" } }),
    prisma.savedLoot.count({
      where: { status: { in: ["NEW", "INTERESTED", "RESEARCHING", "APPLYING", "WAITING"] } },
    }),
  ]);

  const estimatedValueCaptured = outcomeRecords.reduce((s, o) => s + (o.valueCaptured ?? 0), 0);

  return {
    topCategories,
    topSources,
    averageMonthlyValue,
    completedOpportunities,
    pendingOpportunities,
    timeInvestedMinutes: metrics.timeInvestedMinutes,
    estimatedValueCaptured,
    recentTrends,
    overlookedAreas,
    metrics,
    learningStatus: {
      enabled: settings.learningEnabled,
      paused: settings.learningPaused,
      eventCount: interactions.length,
    },
  };
}

export async function getGoals(): Promise<GoalProgress[]> {
  const userId = await resolveUserId();
  const goals = await prisma.intelligenceGoal.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  const ctx = await buildGoalContext(userId);
  return goals.map((g) =>
    computeGoalProgress(
      {
        id: g.id,
        goalType: g.goalType,
        title: g.title,
        description: g.description,
        targetValue: g.targetValue,
        currentValue: g.currentValue,
        period: g.period,
        isActive: g.isActive,
      },
      ctx
    )
  );
}

async function buildGoalContext(userId: string) {
  const oppIds = await getUserOpportunityIds(userId);
  const oppScope = opportunityIdScope(oppIds);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);

  const [grantWins, weekApps, savings, localEngaged, avgPaperwork, aboveMin] = await Promise.all([
    prisma.opportunityOutcome.count({
      where: {
        ...oppScope,
        createdAt: { gte: monthStart },
        outcome: { in: ["APPROVED", "COMPLETED", "REDEEMED"] },
        opportunity: { category: "GRANTS", userId },
      },
    }),
    prisma.interactionEvent.count({
      where: { ...oppScope, type: "APPLICATION_STARTED", createdAt: { gte: weekStart } },
    }),
    prisma.opportunityOutcome.aggregate({
      where: { ...oppScope, outcome: { in: ["REDEEMED", "PURCHASED", "COMPLETED"] } },
      _sum: { valueCaptured: true },
    }),
    prisma.interactionEvent.count({
      where: {
        ...oppScope,
        type: { in: ["OPENED", "SAVED"] },
        metadata: { contains: "local" },
      },
    }),
    prisma.opportunity.aggregate({ where: { userId }, _avg: { paperworkBurden: true } }),
    prisma.opportunity.count({ where: { userId, estimatedValue: { gte: 1000 } } }),
  ]);

  return {
    grantsWonThisMonth: grantWins,
    applicationsThisWeek: weekApps,
    savingsCaptured: savings._sum.valueCaptured ?? 0,
    localOpportunitiesEngaged: localEngaged,
    avgPaperworkBurden: avgPaperwork._avg.paperworkBurden ?? 5,
    opportunitiesAboveMinValue: aboveMin,
  };
}

async function refreshGoalProgress(userId: string) {
  const goals = await prisma.intelligenceGoal.findMany({ where: { userId, isActive: true } });
  const ctx = await buildGoalContext(userId);
  for (const g of goals) {
    const progress = computeGoalProgress(
      {
        id: g.id,
        goalType: g.goalType,
        title: g.title,
        description: g.description,
        targetValue: g.targetValue,
        currentValue: g.currentValue,
        period: g.period,
        isActive: g.isActive,
      },
      ctx
    );
    await prisma.intelligenceGoal.update({
      where: { id: g.id },
      data: { currentValue: progress.currentValue },
    });
  }
}

export async function createGoal(
  userId: string,
  goalType: GoalType,
  title: string,
  options: { description?: string; targetValue?: number; period?: string } = {}
) {
  const goal = await prisma.intelligenceGoal.create({
    data: {
      userId,
      goalType,
      title,
      description: options.description ?? "",
      targetValue: options.targetValue ?? DEFAULT_GOAL_TARGETS[goalType] ?? null,
      period: options.period ?? "monthly",
    },
  });
  await refreshGoalProgress(userId);
  return goal;
}

export async function deleteGoal(userId: string, id: string) {
  const { count } = await prisma.intelligenceGoal.deleteMany({ where: { id, userId } });
  if (count === 0) throw new Error("Goal not found");
}

export async function toggleGoalActive(userId: string, id: string, isActive: boolean) {
  const { count } = await prisma.intelligenceGoal.updateMany({ where: { id, userId }, data: { isActive } });
  if (count === 0) throw new Error("Goal not found");
}

export async function resetLearning(userId: string) {
  await savePreferences(resetPreferences());
  const oppIds = await getUserOpportunityIds(userId);
  const oppScope = opportunityIdScope(oppIds);
  await prisma.interactionEvent.deleteMany({ where: oppScope });
  await prisma.opportunityOutcome.deleteMany({ where: oppScope });
  await prisma.recommendationFeedback.deleteMany({ where: oppScope });
  await auditSensitiveMutation(userId, "delete", "learning.reset", "LearnedPreferences", userId, {});
  return { success: true };
}

export async function resetPreferencesOnly() {
  await savePreferences(resetPreferences());
  return { success: true };
}

export async function exportLearningData(includeHistory = false) {
  const userId = await resolveUserId();
  const userOpps = await prisma.opportunity.findMany({ where: { userId }, select: { id: true } });
  const oppIds = userOpps.map((o) => o.id);
  const oppScope = oppIds.length ? { opportunityId: { in: oppIds } } : { opportunityId: "__none__" };

  const [settings, prefs, interactionCount, outcomeCount, feedbackCount, goals, interactions, outcomes, feedback] =
    await Promise.all([
      getIntelligenceSettings(),
      getLearnedPreferences(),
      prisma.interactionEvent.count({ where: oppScope }),
      prisma.opportunityOutcome.count({ where: oppScope }),
      prisma.recommendationFeedback.count({ where: oppScope }),
      prisma.intelligenceGoal.findMany({ where: { userId } }),
      includeHistory ? prisma.interactionEvent.findMany({ where: oppScope, take: 1000 }) : Promise.resolve(undefined),
      includeHistory
        ? prisma.opportunityOutcome.findMany({ where: oppScope, include: { opportunity: true }, take: 1000 })
        : Promise.resolve(undefined),
      includeHistory
        ? prisma.recommendationFeedback.findMany({ where: oppScope, include: { opportunity: true }, take: 1000 })
        : Promise.resolve(undefined),
    ]);

  await auditSensitiveMutation(userId, "export", "learning.export", "LearnedPreferences", userId, {
    includeHistory,
  });

  return buildLearningExport({
    settings,
    preferences: prefs,
    interactionCount,
    outcomeCount,
    feedbackCount,
    goals,
    includeHistory,
    interactions,
    outcomes,
    feedback,
  });
}

export async function importLearningData(json: string) {
  const parsed = parseLearningImport(json);
  if (parsed.error) return { error: parsed.error };

  const current = await getLearnedPreferences();
  const currentSettings = await getIntelligenceSettings();

  if (parsed.preferences) {
    await savePreferences(mergeImportedPreferences(current, parsed.preferences));
  }
  if (parsed.settings) {
    await updateIntelligenceSettings({ ...currentSettings, ...parsed.settings });
  }

  return { success: true };
}

export async function pauseLearning(paused: boolean) {
  return updateIntelligenceSettings({ learningPaused: paused });
}

export async function setLearningEnabled(enabled: boolean) {
  return updateIntelligenceSettings({ learningEnabled: enabled });
}

export async function getExplanationForOpportunity(opportunityId: string) {
  const opp = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    include: { score: true, source: true },
  });
  if (!opp) return null;

  const profile = await import("./profile").then((m) => m.getActiveProfileForMatching());
  let matchScore = 0;
  if (profile) {
    const { calculateProfileMatch, opportunityToMatchingInput } = await import("@/lib/matching");
    matchScore = calculateProfileMatch(profile, opportunityToMatchingInput(opp)).matchScore;
  }

  const ranking = await rankOpportunity({
    id: opp.id,
    category: opp.category,
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    paperworkBurden: opp.paperworkBurden,
    contractBurden: opp.contractBurden,
    locationLimits: opp.locationLimits,
    sourceId: opp.sourceId,
    sourceName: opp.source?.name,
    lootScore: opp.score?.totalScore ?? 0,
    matchScore,
    deadline: opp.deadline,
  });

  return ranking;
}

export async function seedDefaultGoalsIfEmpty(userId: string) {
  const count = await prisma.intelligenceGoal.count({ where: { userId } });
  if (count > 0) return;

  await createGoal(userId, "FIND_GRANT_MONTHLY", "Find at least one grant this month");
  await createGoal(userId, "INCREASE_SAVINGS", "Increase savings opportunities", {
    targetValue: 500,
  });
}
