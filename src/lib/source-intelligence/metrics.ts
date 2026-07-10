import type { SourceMetricsData, SourceForRanking } from "./types";
import { REPUTATION_SCORES } from "./types";

const EFFORT_VALUES: Record<string, number> = {
  MINIMAL: 1, LOW: 2, MEDIUM: 3, HIGH: 4, EXTREME: 5,
};

export interface OpportunityForMetrics {
  estimatedValue: number;
  effortLevel: string;
  paperworkBurden: number;
  scamRisk: number;
  createdAt: Date;
  score?: { totalScore: number } | null;
  savedLoot?: { status: string } | null;
  riskFlags?: { type: string }[];
}

export function calculateSourceMetrics(
  opportunities: OpportunityForMetrics[],
  outcomes: { outcome: string; valueCaptured: number | null }[] = []
): SourceMetricsData {
  const total = opportunities.length;
  if (total === 0) {
    return {
      totalOpportunities: 0,
      approvedOpportunities: 0,
      rejectedOpportunities: 0,
      scamFlags: 0,
      averageLootScore: 0,
      averageUserRating: 0,
      averageValue: 0,
      highestValueFound: 0,
      avgDaysBetweenFinds: 0,
      winRate: 0,
      averagePaperwork: 0,
      averageEffort: 0,
      averageRoiEstimate: 0,
      intelligenceScore: 0,
    };
  }

  const scores = opportunities.map((o) => o.score?.totalScore ?? 0);
  const values = opportunities.map((o) => o.estimatedValue);
  const approved = opportunities.filter(
    (o) => o.savedLoot && ["WON", "INTERESTED", "APPLYING", "WAITING"].includes(o.savedLoot.status)
  ).length;
  const rejected = opportunities.filter(
    (o) => o.savedLoot && ["LOST", "ARCHIVED"].includes(o.savedLoot.status)
  ).length;
  const scamFlags = opportunities.filter(
    (o) => o.scamRisk >= 7 || (o.riskFlags?.length ?? 0) >= 3
  ).length;

  const wins = outcomes.filter((o) =>
    ["APPROVED", "COMPLETED", "REDEEMED", "PURCHASED"].includes(o.outcome)
  ).length;
  const applied = outcomes.filter((o) =>
    ["APPLIED", "APPROVED", "DENIED", "COMPLETED"].includes(o.outcome)
  ).length;

  const sortedDates = [...opportunities].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  let avgDaysBetween = 0;
  if (sortedDates.length > 1) {
    const gaps: number[] = [];
    for (let i = 1; i < sortedDates.length; i++) {
      gaps.push(
        (sortedDates[i].createdAt.getTime() - sortedDates[i - 1].createdAt.getTime()) / (1000 * 60 * 60 * 24)
      );
    }
    avgDaysBetween = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  }

  const avgPaperwork = opportunities.reduce((s, o) => s + o.paperworkBurden, 0) / total;
  const avgEffort =
    opportunities.reduce((s, o) => s + (EFFORT_VALUES[o.effortLevel] ?? 3), 0) / total;
  const avgScore = scores.reduce((a, b) => a + b, 0) / total;
  const avgValue = values.reduce((a, b) => a + b, 0) / total;
  const highestValue = Math.max(...values);
  const winRate = applied > 0 ? (wins / applied) * 100 : 0;

  const timePerOpp = avgEffort * 60;
  const roiEstimate = timePerOpp > 0 ? avgValue / timePerOpp : 0;

  const intelligenceScore = calculateIntelligenceScore({
    averageLootScore: avgScore,
    winRate,
    scamFlags,
    totalOpportunities: total,
    averageValue: avgValue,
    avgDaysBetweenFinds: avgDaysBetween,
  });

  return {
    totalOpportunities: total,
    approvedOpportunities: approved,
    rejectedOpportunities: rejected,
    scamFlags,
    averageLootScore: Math.round(avgScore * 10) / 10,
    averageUserRating: 0,
    averageValue: Math.round(avgValue),
    highestValueFound: highestValue,
    avgDaysBetweenFinds: Math.round(avgDaysBetween * 10) / 10,
    winRate: Math.round(winRate),
    averagePaperwork: Math.round(avgPaperwork * 10) / 10,
    averageEffort: Math.round(avgEffort * 10) / 10,
    averageRoiEstimate: Math.round(roiEstimate),
    intelligenceScore,
  };
}

export function calculateIntelligenceScore(metrics: {
  averageLootScore: number;
  winRate: number;
  scamFlags: number;
  totalOpportunities: number;
  averageValue: number;
  avgDaysBetweenFinds: number;
}): number {
  let score = 0;
  score += metrics.averageLootScore * 0.35;
  score += metrics.winRate * 0.25;
  score += Math.min(20, metrics.totalOpportunities * 2);
  score += Math.min(15, metrics.averageValue / 1000);
  score -= metrics.scamFlags * 5;
  if (metrics.avgDaysBetweenFinds > 0 && metrics.avgDaysBetweenFinds < 14) score += 10;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function rankSources(sources: SourceForRanking[]): SourceForRanking[] {
  return [...sources].sort((a, b) => {
    const scoreA = computeRankScore(a);
    const scoreB = computeRankScore(b);
    return scoreB - scoreA;
  });
}

function computeRankScore(source: SourceForRanking): number {
  if (!source.isActive || source.complianceStatus === "BLOCKED") return 0;
  if (source.reputation === "BLOCKED" || source.reputation === "HIGH_RISK") return 0;

  let score = REPUTATION_SCORES[source.reputation] ?? 30;
  score += source.metrics?.intelligenceScore ?? 0;
  score += source.popularity * 0.5;
  if (source.complianceStatus === "COMPLIANT") score += 10;
  if (source.complianceStatus === "RESTRICTED") score -= 20;
  return score;
}
