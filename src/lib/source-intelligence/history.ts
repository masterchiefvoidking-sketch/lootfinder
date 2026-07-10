import type { SourceHistoryEventType } from "@/generated/prisma/client";

export interface HistoryEntry {
  eventType: SourceHistoryEventType;
  field: string;
  previousValue: string;
  newValue: string;
  explanation: string;
}

export function createHistoryEntry(
  eventType: SourceHistoryEventType,
  field: string,
  previousValue: string,
  newValue: string,
  explanation?: string
): HistoryEntry {
  return {
    eventType,
    field,
    previousValue,
    newValue,
    explanation: explanation ?? `${field} changed from "${previousValue}" to "${newValue}"`,
  };
}

export function reputationChangeEntry(
  previous: string,
  newRep: string,
  reason: string
): HistoryEntry {
  return createHistoryEntry(
    "REPUTATION_CHANGED",
    "reputation",
    previous,
    newRep,
    `Reputation updated: ${reason}`
  );
}

export function inferReputationFromEvidence(metrics: {
  scamFlags: number;
  winRate: number;
  averageLootScore: number;
  totalOpportunities: number;
}, current: string, isVerified: boolean, isGovernment: boolean): string | null {
  if (metrics.scamFlags >= 3) return "HIGH_RISK";
  if (metrics.scamFlags >= 1 && metrics.winRate < 20) return "MIXED_QUALITY";
  if (isGovernment && isVerified) return "OFFICIAL_GOVERNMENT";
  if (isVerified && metrics.averageLootScore >= 70) return "VERIFIED";
  if (metrics.winRate >= 60 && metrics.totalOpportunities >= 3) return "KNOWN_RELIABLE";
  if (metrics.totalOpportunities >= 5 && metrics.averageLootScore < 40) return "MIXED_QUALITY";
  return null;
}
