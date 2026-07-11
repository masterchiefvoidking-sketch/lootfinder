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

const TRUST_SCORES: Record<string, number> = {
  VERIFIED: 100,
  HIGH: 85,
  MEDIUM: 65,
  LOW: 40,
  UNVERIFIED: 25,
};

const EFFORT_SCORES: Record<string, number> = {
  MINIMAL: 100,
  LOW: 80,
  MEDIUM: 60,
  HIGH: 35,
  EXTREME: 15,
};

export function rankOpportunity(
  opp: RankableOpportunity,
  query?: string
): RankedResult {
  const factors: RankingFactor[] = [];

  const profileFactor: RankingFactor = {
    name: "Profile Match",
    score: opp.matchScore,
    weight: 0.2,
    explanation: opp.matchScore >= 75
      ? `Strong fit for your profile (${opp.matchScore}%)`
      : opp.matchScore >= 50
        ? `Moderate profile match (${opp.matchScore}%)`
        : `Limited profile match (${opp.matchScore}%)`,
  };
  factors.push(profileFactor);

  const lootFactor: RankingFactor = {
    name: "Loot Score",
    score: opp.lootScore,
    weight: 0.18,
    explanation: opp.lootScore >= 90
      ? `Legendary loot score (${opp.lootScore})`
      : opp.lootScore >= 75
        ? `Strong value-to-effort ratio (${opp.lootScore})`
        : `Loot score: ${opp.lootScore}`,
  };
  factors.push(lootFactor);

  const trustScore = TRUST_SCORES[opp.sourceTrustLevel ?? "MEDIUM"] ?? 65;
  factors.push({
    name: "Source Trust",
    score: trustScore,
    weight: 0.12,
    explanation: `Source trust level: ${opp.sourceTrustLevel ?? "MEDIUM"} (${trustScore}/100)`,
  });

  const daysSinceUpdate = (Date.now() - opp.updatedAt.getTime()) / (1000 * 60 * 60 * 24);
  const freshnessScore = Math.max(0, 100 - daysSinceUpdate * 3);
  factors.push({
    name: "Freshness",
    score: Math.round(freshnessScore),
    weight: 0.08,
    explanation: daysSinceUpdate < 7
      ? "Recently updated opportunity"
      : `Last updated ${Math.round(daysSinceUpdate)} days ago`,
  });

  const valueScore = Math.min(100, Math.round((opp.estimatedValue / 10000) * 100));
  factors.push({
    name: "Estimated Value",
    score: valueScore,
    weight: 0.12,
    explanation: `Estimated value: $${opp.estimatedValue.toLocaleString()}`,
  });

  const effortScore = EFFORT_SCORES[opp.effortLevel] ?? 50;
  factors.push({
    name: "Effort Required",
    score: effortScore,
    weight: 0.08,
    explanation: `${opp.effortLevel} effort (${opp.estimatedTimeMinutes} min estimated)`,
  });

  let urgencyScore = 50;
  if (opp.deadline) {
    const daysLeft = (opp.deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    urgencyScore = daysLeft <= 0 ? 0 : daysLeft <= 7 ? 95 : daysLeft <= 30 ? 75 : 40;
    factors.push({
      name: "Deadline Urgency",
      score: urgencyScore,
      weight: 0.1,
      explanation: daysLeft <= 7
        ? `Closing soon — ${Math.max(0, Math.round(daysLeft))} days left`
        : `Deadline in ${Math.round(daysLeft)} days`,
    });
  } else {
    factors.push({
      name: "Deadline Urgency",
      score: 30,
      weight: 0.05,
      explanation: "No deadline — lower urgency",
    });
  }

  if (opp.historicalSuccessRate != null) {
    factors.push({
      name: "Historical Success",
      score: Math.round(opp.historicalSuccessRate * 100),
      weight: 0.07,
      explanation: `${Math.round(opp.historicalSuccessRate * 100)}% success rate in this category`,
    });
  }

  if (opp.confidenceScore != null) {
    factors.push({
      name: "Confidence Score",
      score: opp.confidenceScore,
      weight: 0.05,
      explanation: `Analyst confidence: ${opp.confidenceScore}%`,
    });
  }

  if (opp.intelligenceScore != null) {
    factors.push({
      name: "User Preferences",
      score: opp.intelligenceScore,
      weight: 0.1,
      explanation: `Personalized ranking boost based on your activity (${opp.intelligenceScore})`,
    });
  }

  if (query) {
    const titleMatch = opp.title.toLowerCase().includes(query.toLowerCase());
    if (titleMatch) {
      factors.push({
        name: "Query Relevance",
        score: 90,
        weight: 0.15,
        explanation: "Title directly matches your search",
      });
    }
  }

  const totalRankScore = Math.round(
    factors.reduce((sum, f) => sum + f.score * f.weight, 0) /
      factors.reduce((sum, f) => sum + f.weight, 0)
  );

  const topFactors = [...factors].sort((a, b) => b.score * b.weight - a.score * a.weight).slice(0, 3);
  const summary = topFactors.map((f) => f.explanation).join("; ");

  return { opportunityId: opp.id, totalRankScore, factors, summary };
}

export function sortByRankScore<T extends { ranking?: RankedResult }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (b.ranking?.totalRankScore ?? 0) - (a.ranking?.totalRankScore ?? 0)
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
