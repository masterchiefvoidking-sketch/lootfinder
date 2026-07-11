import { rankForUser } from "@/lib/ranking/engine";
import type { RankableOpportunityInput, RankingContext } from "@/lib/ranking/types";
import { primaryRankReason } from "@/lib/ranking/explain";
import type { RankingFactor, RankedResult } from "./types";

export interface RankableOpportunity {
  id: string;
  title: string;
  category: string;
  estimatedValue: number;
  effortLevel: string;
  estimatedTimeMinutes: number;
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lootScore: number;
  matchScore: number;
  sourceTrustLevel?: string;
  confidenceScore?: number;
  intelligenceScore?: number;
  historicalSuccessRate?: number;
  recentActivityBoost?: number;
}

function toCanonicalInput(opp: RankableOpportunity, query?: string): RankableOpportunityInput {
  return {
    id: opp.id,
    title: opp.title,
    category: opp.category,
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    estimatedTimeMinutes: opp.estimatedTimeMinutes,
    deadline: opp.deadline,
    createdAt: opp.createdAt,
    updatedAt: opp.updatedAt,
    lootScore: opp.lootScore,
    matchScore: opp.matchScore,
    sourceTrustLevel: opp.sourceTrustLevel,
    confidenceScore: opp.confidenceScore ?? null,
    userPreferenceScore: opp.intelligenceScore,
    queryRelevance: query ? undefined : undefined,
  };
}

function toLegacyResult(
  result: ReturnType<typeof rankForUser>[number],
): RankedResult {
  const factors: RankingFactor[] = Object.values(result.factors)
    .filter(Boolean)
    .map((f) => ({
      name: f!.label,
      score: f!.normalized,
      weight: f!.weight,
      explanation: f!.explanation,
    }));

  return {
    opportunityId: result.opportunityId,
    totalRankScore: result.rankScore,
    factors,
    summary: primaryRankReason(result),
    rankBand: result.rankBand,
    version: result.version,
  };
}

export function rankOpportunity(
  opp: RankableOpportunity,
  query?: string,
  context: RankingContext = query ? "SEARCH" : "DISCOVERY",
): RankedResult {
  const [result] = rankForUser({
    userId: "adapter",
    opportunities: [toCanonicalInput(opp, query)],
    options: { context, query },
  });
  return toLegacyResult(result!);
}

export function sortByRankScore<T extends { ranking?: RankedResult }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (b.ranking?.totalRankScore ?? 0) - (a.ranking?.totalRankScore ?? 0),
  );
}

export function paginateResults<T>(items: T[], page: number, pageSize: number): {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  const safePageSize = Math.min(Math.max(pageSize, 1), 100);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * safePageSize;
  return {
    items: items.slice(start, start + safePageSize),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}
