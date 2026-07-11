import { rankForUser } from "@/lib/ranking/engine";
import type { RankableOpportunityInput } from "@/lib/ranking/types";
import type { PriorityFactor, PriorityResult } from "./types";

export interface PriorityInput {
  opportunityId: string;
  lootScore: number;
  deadlineDays: number | null;
  estimatedValue: number;
  profileFit: number;
  projectRelevance: number;
  historicalSuccess: number;
  confidence: number;
  estimatedEffortHours: number;
}

function deadlineFromDays(days: number | null): Date | null {
  if (days == null) return null;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function toCanonicalInput(input: PriorityInput): RankableOpportunityInput {
  const now = new Date();
  return {
    id: input.opportunityId,
    title: input.opportunityId,
    category: "GRANTS",
    estimatedValue: input.estimatedValue,
    effortLevel: "MEDIUM",
    deadline: deadlineFromDays(input.deadlineDays),
    createdAt: now,
    updatedAt: now,
    lootScore: input.lootScore,
    matchScore: input.profileFit,
    confidenceScore: input.confidence,
    projectRelevance: input.projectRelevance,
    userPreferenceScore: input.historicalSuccess,
  };
}

/** @deprecated Use rankForUser from @/lib/ranking with EXECUTIVE context */
export function computePriorityScore(input: PriorityInput): PriorityResult {
  const [result] = rankForUser({
    userId: "adapter",
    opportunities: [toCanonicalInput(input)],
    options: { context: "EXECUTIVE" },
  });

  const factors: PriorityFactor[] = Object.values(result!.factors)
    .filter(Boolean)
    .map((f) => ({
    name: f!.label,
    weight: f!.weight,
    score: f!.normalized,
    explanation: f!.explanation,
  }));

  return {
    opportunityId: input.opportunityId,
    totalScore: result!.rankScore,
    factors,
    summary: result!.reasons[0] ?? `Priority score ${result!.rankScore}`,
    rankBand: result!.rankBand,
    version: result!.version,
  };
}

export function rankByPriority<T extends { totalScore: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.totalScore - a.totalScore);
}
