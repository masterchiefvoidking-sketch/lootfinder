import type { SourceHealthSnapshot, SourceMetricsData } from "./types";
import { REPUTATION_SCORES } from "./types";
import type { SourceReputation, ComplianceStatus } from "@/generated/prisma/client";

export function calculateHealthScore(
  metrics: SourceMetricsData,
  reputation: SourceReputation,
  complianceStatus: ComplianceStatus,
  isActive: boolean
): number {
  if (!isActive || complianceStatus === "BLOCKED" || reputation === "BLOCKED") return 0;

  let health = metrics.intelligenceScore * 0.5;
  health += REPUTATION_SCORES[reputation] * 0.3;
  if (complianceStatus === "COMPLIANT") health += 10;
  if (complianceStatus === "RESTRICTED") health -= 15;
  if (metrics.scamFlags > 0) health -= metrics.scamFlags * 8;
  if (metrics.totalOpportunities === 0) health = Math.min(health, 40);

  return Math.max(0, Math.min(100, Math.round(health)));
}

export function needsReview(
  metrics: SourceMetricsData,
  reputation: SourceReputation,
  complianceStatus: ComplianceStatus,
  lastCheckedAt: Date | null
): boolean {
  if (complianceStatus === "NEEDS_REVIEW") return true;
  if (reputation === "UNVERIFIED" || reputation === "HIGH_RISK") return true;
  if (metrics.scamFlags >= 2) return true;
  if (!lastCheckedAt) return true;
  const daysSinceCheck = (Date.now() - lastCheckedAt.getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceCheck > 90) return true;
  return false;
}

export function buildHealthDashboard(snapshots: SourceHealthSnapshot[]) {
  const active = snapshots.filter((s) => s.healthScore > 0);

  return {
    mostProductive: [...active].sort((a, b) => b.totalOpportunities - a.totalOpportunities).slice(0, 5),
    fastestGrowing: [...active].sort((a, b) => b.growthRate - a.growthRate).slice(0, 5),
    highestValue: [...active].sort((a, b) => b.averageValue - a.averageValue).slice(0, 5),
    mostTrusted: [...active].sort((a, b) => b.trustScore - a.trustScore).slice(0, 5),
    needsReview: snapshots.filter((s) => s.needsReview).slice(0, 10),
    recentlyAdded: snapshots.filter((s) => s.totalOpportunities <= 2).slice(0, 5),
    inactive: snapshots.filter((s) => s.healthScore === 0).slice(0, 5),
    lowestPerforming: [...active].sort((a, b) => a.intelligenceScore - b.intelligenceScore).slice(0, 5),
  };
}

export function calculateGrowthRate(
  currentOpportunities: number,
  previousOpportunities: number
): number {
  if (previousOpportunities === 0) return currentOpportunities > 0 ? 100 : 0;
  return Math.round(((currentOpportunities - previousOpportunities) / previousOpportunities) * 100);
}
