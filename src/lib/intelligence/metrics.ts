import type { SuccessMetrics } from "./types";

export interface OutcomeRecord {
  outcome: string;
  valueCaptured: number | null;
  timeInvestedMinutes: number | null;
  createdAt: Date;
  category: string;
  sourceId: string | null;
  sourceName?: string;
  paperworkBurden?: number;
}

export interface InteractionRecord {
  type: string;
  createdAt: Date;
  opportunityId: string | null;
}

const SUCCESS_OUTCOMES = new Set(["APPROVED", "COMPLETED", "REDEEMED", "PURCHASED", "WON"]);
const APPLIED_OUTCOMES = new Set(["APPLIED", "APPROVED", "DENIED", "WITHDRAWN", "COMPLETED", "REDEEMED", "PURCHASED"]);
const COMPLETED_OUTCOMES = new Set(["COMPLETED", "REDEEMED", "PURCHASED", "APPROVED"]);

export function calculateSuccessMetrics(
  outcomes: OutcomeRecord[],
  interactions: InteractionRecord[],
  paperworkBurdenByOpp: Map<string, number> = new Map()
): SuccessMetrics {
  const applied = outcomes.filter((o) => APPLIED_OUTCOMES.has(o.outcome));
  const successes = outcomes.filter((o) => SUCCESS_OUTCOMES.has(o.outcome));
  const completed = outcomes.filter((o) => COMPLETED_OUTCOMES.has(o.outcome));

  const applicationSuccessRate =
    applied.length > 0 ? Math.round((successes.length / applied.length) * 100) : 0;

  const valuesWithAmount = outcomes.filter((o) => o.valueCaptured != null && o.valueCaptured > 0);
  const averageValueObtained =
    valuesWithAmount.length > 0
      ? Math.round(
          valuesWithAmount.reduce((s, o) => s + (o.valueCaptured ?? 0), 0) / valuesWithAmount.length
        )
      : 0;

  const timeInvestedMinutes = outcomes.reduce((s, o) => s + (o.timeInvestedMinutes ?? 0), 0);

  const totalValue = valuesWithAmount.reduce((s, o) => s + (o.valueCaptured ?? 0), 0);
  const hours = timeInvestedMinutes / 60;
  const estimatedReturnPerHour = hours > 0 ? Math.round(totalValue / hours) : 0;

  const paperworkTimes = outcomes
    .filter((o) => o.timeInvestedMinutes != null)
    .map((o) => o.timeInvestedMinutes!);
  const averagePaperworkTime =
    paperworkTimes.length > 0
      ? Math.round(paperworkTimes.reduce((a, b) => a + b, 0) / paperworkTimes.length)
      : 0;

  const categoryMap = new Map<string, { wins: number; total: number }>();
  for (const o of outcomes) {
    const entry = categoryMap.get(o.category) ?? { wins: 0, total: 0 };
    entry.total++;
    if (SUCCESS_OUTCOMES.has(o.outcome)) entry.wins++;
    categoryMap.set(o.category, entry);
  }
  const categorySuccessRates = [...categoryMap.entries()].map(([category, { wins, total }]) => ({
    category,
    rate: total > 0 ? Math.round((wins / total) * 100) : 0,
    count: total,
  }));

  const sourceMap = new Map<string, { wins: number; total: number; name: string }>();
  for (const o of outcomes) {
    if (!o.sourceId) continue;
    const entry = sourceMap.get(o.sourceId) ?? { wins: 0, total: 0, name: o.sourceName ?? o.sourceId };
    entry.total++;
    if (SUCCESS_OUTCOMES.has(o.outcome)) entry.wins++;
    sourceMap.set(o.sourceId, entry);
  }
  const sourceSuccessRates = [...sourceMap.entries()].map(([sourceId, { wins, total, name }]) => ({
    sourceId,
    sourceName: name,
    rate: total > 0 ? Math.round((wins / total) * 100) : 0,
    count: total,
  }));

  const opened = interactions.filter((i) => i.type === "OPENED").length;
  const completionRate = opened > 0 ? Math.round((completed.length / opened) * 100) : 0;

  const responseTimes = computeResponseTimes(interactions, outcomes);
  const averageResponseTimeDays =
    responseTimes.length > 0
      ? Math.round((responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length) * 10) / 10
      : 0;

  const decisionTimes = computeDecisionTimes(interactions);
  const averageDecisionTimeDays =
    decisionTimes.length > 0
      ? Math.round((decisionTimes.reduce((a, b) => a + b, 0) / decisionTimes.length) * 10) / 10
      : 0;

  return {
    applicationSuccessRate,
    averageValueObtained,
    timeInvestedMinutes,
    estimatedReturnPerHour,
    averagePaperworkTime,
    categorySuccessRates,
    sourceSuccessRates,
    completionRate,
    averageResponseTimeDays,
    averageDecisionTimeDays,
  };
}

function computeResponseTimes(
  interactions: InteractionRecord[],
  outcomes: OutcomeRecord[]
): number[] {
  const appliedByOpp = new Map<string, Date>();
  for (const i of interactions) {
    if (i.type === "APPLICATION_STARTED" && i.opportunityId) {
      appliedByOpp.set(i.opportunityId, i.createdAt);
    }
  }
  const times: number[] = [];
  for (const o of outcomes) {
    if (!SUCCESS_OUTCOMES.has(o.outcome) && o.outcome !== "DENIED") continue;
    const appliedAt = [...appliedByOpp.values()][0];
    if (appliedAt) {
      const days = (o.createdAt.getTime() - appliedAt.getTime()) / (1000 * 60 * 60 * 24);
      if (days >= 0) times.push(days);
    }
  }
  return times;
}

function computeDecisionTimes(interactions: InteractionRecord[]): number[] {
  const opened = interactions.filter((i) => i.type === "OPENED" && i.opportunityId);
  const saved = interactions.filter((i) => i.type === "SAVED" && i.opportunityId);
  const times: number[] = [];
  for (const s of saved) {
    const open = opened.find((o) => o.opportunityId === s.opportunityId);
    if (open) {
      const days = (s.createdAt.getTime() - open.createdAt.getTime()) / (1000 * 60 * 60 * 24);
      if (days >= 0) times.push(days);
    }
  }
  return times;
}

export function buildDashboardInsights(
  metrics: SuccessMetrics,
  prefs: { favoriteCategories: Record<string, number> },
  allCategories: string[]
): { recentTrends: string[]; overlookedAreas: string[] } {
  const recentTrends: string[] = [];
  const overlookedAreas: string[] = [];

  if (metrics.applicationSuccessRate >= 50) {
    recentTrends.push(`Application success rate is ${metrics.applicationSuccessRate}% — above average`);
  } else if (metrics.applicationSuccessRate > 0) {
    recentTrends.push(`Application success rate is ${metrics.applicationSuccessRate}% — room to improve`);
  }

  if (metrics.estimatedReturnPerHour > 0) {
    recentTrends.push(`Estimated return of $${metrics.estimatedReturnPerHour}/hr based on recorded outcomes`);
  }

  const topCat = metrics.categorySuccessRates.sort((a, b) => b.rate - a.rate)[0];
  if (topCat && topCat.count >= 2) {
    recentTrends.push(`${topCat.category.replace(/_/g, " ").toLowerCase()} has your highest success rate (${topCat.rate}%)`);
  }

  const engagedCats = new Set(Object.keys(prefs.favoriteCategories));
  for (const cat of allCategories) {
    if (!engagedCats.has(cat)) {
      overlookedAreas.push(`You haven't engaged with ${cat.replace(/_/g, " ").toLowerCase()} opportunities yet`);
    }
  }

  const lowSuccess = metrics.categorySuccessRates.filter((c) => c.count >= 2 && c.rate < 30);
  for (const c of lowSuccess.slice(0, 3)) {
    overlookedAreas.push(`Consider reviewing strategy for ${c.category.replace(/_/g, " ").toLowerCase()} (${c.rate}% success)`);
  }

  return { recentTrends: recentTrends.slice(0, 5), overlookedAreas: overlookedAreas.slice(0, 5) };
}
