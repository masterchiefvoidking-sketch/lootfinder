import type { PerformanceRanking } from "./types";

export interface RankableOpportunity {
  id: string;
  title: string;
  estimatedValue: number;
  confirmedValue: number;
  hoursInvested: number;
  effortLevel: string;
  roi: number;
  sourceName?: string;
  category: string;
  confidenceScore?: number;
  completionDays?: number;
}

const EFFORT_ORDER: Record<string, number> = {
  MINIMAL: 1, LOW: 2, MEDIUM: 3, HIGH: 4, EXTREME: 5,
};

export function rankOpportunities(opps: RankableOpportunity[]) {
  return {
    highestValue: opps
      .sort((a, b) => b.estimatedValue - a.estimatedValue)
      .slice(0, 5)
      .map((o): PerformanceRanking => ({
        id: o.id,
        title: o.title,
        metric: "value",
        value: o.estimatedValue,
        opportunityId: o.id,
      })),
    highestRoi: opps
      .filter((o) => o.roi > 0)
      .sort((a, b) => b.roi - a.roi)
      .slice(0, 5)
      .map((o): PerformanceRanking => ({
        id: o.id,
        title: o.title,
        metric: "roi",
        value: o.roi,
        opportunityId: o.id,
      })),
    lowestEffort: opps
      .sort((a, b) => (EFFORT_ORDER[a.effortLevel] ?? 3) - (EFFORT_ORDER[b.effortLevel] ?? 3))
      .slice(0, 5)
      .map((o): PerformanceRanking => ({
        id: o.id,
        title: o.title,
        metric: "effort",
        value: o.effortLevel,
        opportunityId: o.id,
      })),
    fastestCompletion: opps
      .filter((o) => o.completionDays != null)
      .sort((a, b) => (a.completionDays ?? 999) - (b.completionDays ?? 999))
      .slice(0, 5)
      .map((o): PerformanceRanking => ({
        id: o.id,
        title: o.title,
        metric: "days",
        value: o.completionDays ?? 0,
        opportunityId: o.id,
      })),
    highestConfidence: opps
      .filter((o) => o.confidenceScore != null)
      .sort((a, b) => (b.confidenceScore ?? 0) - (a.confidenceScore ?? 0))
      .slice(0, 5)
      .map((o): PerformanceRanking => ({
        id: o.id,
        title: o.title,
        metric: "confidence",
        value: o.confidenceScore ?? 0,
        opportunityId: o.id,
      })),
  };
}

export function rankSourcesByValue(
  sources: { sourceId: string; name: string; value: number; confirmed: number }[]
): PerformanceRanking[] {
  return sources
    .sort((a, b) => b.confirmed - a.confirmed || b.value - a.value)
    .slice(0, 5)
    .map((s) => ({
      id: s.sourceId,
      title: s.name,
      metric: "source_value",
      value: s.confirmed || s.value,
    }));
}

export function rankCategoriesByValue(
  categories: { category: string; value: number; confirmed: number }[]
): PerformanceRanking[] {
  return categories
    .sort((a, b) => b.confirmed - a.confirmed || b.value - a.value)
    .slice(0, 5)
    .map((c) => ({
      id: c.category,
      title: c.category,
      metric: "category_value",
      value: c.confirmed || c.value,
    }));
}
