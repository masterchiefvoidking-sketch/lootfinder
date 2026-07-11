import type { FreshnessResult, FreshnessStatus, VerificationClaimType } from "./types";

const CLAIM_FRESHNESS_DAYS: Partial<Record<VerificationClaimType, number>> = {
  PROGRAM_STATUS: 30,
  DEADLINE: 14,
  FUNDING_AMOUNT: 60,
  ELIGIBILITY: 90,
  LISTING_PRICE: 3,
  MARKET_VALUE_ESTIMATE: 7,
  REBATE_AMOUNT: 45,
  SOURCE_IDENTITY: 180,
};

export function calculateFreshness(input: {
  claimType?: VerificationClaimType;
  lastVerifiedAt?: Date | null;
  lastModifiedAt?: Date | null;
  expectedUpdateFreqDays?: number;
  now?: Date;
}): FreshnessResult {
  const now = input.now ?? new Date();
  const windowDays =
    (input.claimType ? CLAIM_FRESHNESS_DAYS[input.claimType] : undefined) ??
    input.expectedUpdateFreqDays ??
    90;

  const reference = input.lastVerifiedAt ?? input.lastModifiedAt;
  if (!reference) {
    return {
      status: "UNKNOWN",
      score: 0,
      reason: "No verification or modification timestamp",
    };
  }

  const daysSince = (now.getTime() - reference.getTime()) / (24 * 60 * 60 * 1000);
  const ratio = daysSince / Math.max(1, windowDays);
  const score = Math.max(0, Math.min(100, Math.round(100 - ratio * 100)));

  let status: FreshnessStatus = "CURRENT";
  if (ratio >= 1.5) status = "EXPIRED";
  else if (ratio >= 1) status = "STALE";
  else if (ratio >= 0.6) status = "AGING";

  const nextReviewAt = new Date(reference.getTime() + windowDays * 24 * 60 * 60 * 1000);

  return {
    status,
    score,
    lastVerifiedAt: input.lastVerifiedAt,
    nextReviewAt,
    reason:
      status === "CURRENT"
        ? "Evidence within expected review window"
        : status === "AGING"
          ? "Evidence aging — review recommended"
          : status === "STALE"
            ? "Evidence may be outdated"
            : "Evidence exceeded freshness window",
  };
}

export function aggregateFreshness(results: FreshnessResult[]): FreshnessResult {
  if (results.length === 0) {
    return { status: "UNKNOWN", score: 0, reason: "No freshness data" };
  }
  const worst = [...results].sort((a, b) => a.score - b.score)[0]!;
  const avgScore = Math.round(results.reduce((s, r) => s + r.score, 0) / results.length);
  return { ...worst, score: avgScore };
}

export function expectedUpdateFreqDays(freq?: string): number {
  const map: Record<string, number> = {
    daily: 1,
    weekly: 7,
    monthly: 30,
    quarterly: 90,
    manual: 180,
    unknown: 90,
  };
  return map[(freq ?? "unknown").toLowerCase()] ?? 90;
}
