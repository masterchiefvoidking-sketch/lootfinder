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

const WEIGHTS = {
  lootScore: 0.2,
  deadline: 0.18,
  value: 0.15,
  profileFit: 0.12,
  projectRelevance: 0.1,
  historicalSuccess: 0.08,
  confidence: 0.1,
  returnOnTime: 0.07,
};

export function computePriorityScore(input: PriorityInput): PriorityResult {
  const deadlineScore =
    input.deadlineDays === null
      ? 30
      : input.deadlineDays <= 0
        ? 100
        : input.deadlineDays <= 3
          ? 95
          : input.deadlineDays <= 7
            ? 80
            : input.deadlineDays <= 14
              ? 60
              : input.deadlineDays <= 30
                ? 40
                : 20;

  const valueScore = Math.min(100, (input.estimatedValue / 50000) * 100);
  const returnOnTime =
    input.estimatedEffortHours > 0
      ? Math.min(100, (input.estimatedValue / input.estimatedEffortHours / 500) * 100)
      : valueScore;

  const factors: PriorityFactor[] = [
  {
    name: "Loot Score",
    weight: WEIGHTS.lootScore,
    score: input.lootScore,
    explanation: `Base opportunity quality score: ${input.lootScore}/100`,
  },
  {
    name: "Deadline Urgency",
    weight: WEIGHTS.deadline,
    score: deadlineScore,
    explanation:
      input.deadlineDays === null
        ? "No deadline — lower urgency"
        : input.deadlineDays <= 0
          ? "Deadline passed or due today"
          : `Due in ${input.deadlineDays} day(s)`,
  },
  {
    name: "Estimated Value",
    weight: WEIGHTS.value,
    score: valueScore,
    explanation: `Potential value: $${input.estimatedValue.toLocaleString()}`,
  },
  {
    name: "Profile Fit",
    weight: WEIGHTS.profileFit,
    score: input.profileFit,
    explanation: `Match to your profile: ${input.profileFit}%`,
  },
  {
    name: "Project Relevance",
    weight: WEIGHTS.projectRelevance,
    score: input.projectRelevance,
    explanation: `Linked to active projects: ${input.projectRelevance}%`,
  },
  {
    name: "Historical Success",
    weight: WEIGHTS.historicalSuccess,
    score: input.historicalSuccess,
    explanation: `Similar opportunities succeeded ${input.historicalSuccess}% of the time`,
  },
  {
    name: "Confidence",
    weight: WEIGHTS.confidence,
    score: input.confidence,
    explanation: `Data confidence: ${input.confidence}%`,
  },
  {
    name: "Return on Time",
    weight: WEIGHTS.returnOnTime,
    score: returnOnTime,
    explanation:
      input.estimatedEffortHours > 0
        ? `$${Math.round(input.estimatedValue / input.estimatedEffortHours)}/hr estimated`
        : "Effort not estimated",
  },
  ];

  const score = Math.round(
    factors.reduce((sum, f) => sum + f.score * f.weight, 0) /
      factors.reduce((sum, f) => sum + f.weight, 0),
  );

  const totalScore = Math.min(100, Math.max(0, score));
  const topFactor = [...factors].sort((a, b) => b.score * b.weight - a.score * a.weight)[0];

  return {
    opportunityId: input.opportunityId,
    totalScore,
    factors,
    summary: topFactor
      ? `Priority driven by ${topFactor.name}: ${topFactor.explanation}`
      : "Priority computed from multiple factors",
  };
}

export function rankByPriority<T extends { totalScore: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.totalScore - a.totalScore);
}
