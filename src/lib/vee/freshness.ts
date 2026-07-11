import type { FreshnessData } from "./types";

export function calculateStaleness(
  lastVerified: Date | null,
  lastModified: Date | null,
  expectedUpdateFreqDays: number,
  now = new Date(),
): { stalenessScore: number; isStale: boolean } {
  const reference = lastVerified ?? lastModified;
  if (!reference) return { stalenessScore: 100, isStale: true };

  const daysSince = (now.getTime() - reference.getTime()) / (24 * 60 * 60 * 1000);
  const threshold = expectedUpdateFreqDays > 0 ? expectedUpdateFreqDays * 2 : 90;

  const stalenessScore = Math.min(100, Math.round((daysSince / threshold) * 100));
  return { stalenessScore, isStale: stalenessScore >= 70 };
}

export function buildFreshnessData(input: {
  createdAt: Date;
  updatedAt: Date;
  lastVerified?: Date | null;
  expectedUpdateFreq?: string;
}): FreshnessData {
  const freqMap: Record<string, number> = {
    daily: 1,
    weekly: 7,
    monthly: 30,
    quarterly: 90,
    manual: 180,
    unknown: 90,
  };
  const freqKey = (input.expectedUpdateFreq ?? "unknown").toLowerCase();
  const freqDays = freqMap[freqKey] ?? 90;

  const { stalenessScore, isStale } = calculateStaleness(
    input.lastVerified ?? null,
    input.updatedAt,
    freqDays,
  );

  return {
    dateDiscovered: input.createdAt,
    lastReviewed: input.updatedAt,
    lastVerified: input.lastVerified ?? null,
    lastModified: input.updatedAt,
    expectedUpdateFreq: input.expectedUpdateFreq ?? "unknown",
    stalenessScore,
    isStale,
  };
}

export function freshnessLabel(score: number): string {
  if (score <= 20) return "Fresh";
  if (score <= 50) return "Current";
  if (score <= 70) return "Aging";
  return "May be outdated";
}
