import type { ScoreRefreshReason } from "@/generated/prisma/client";

export interface ScoreChangeContext {
  previousScore: number;
  newScore: number;
  deadlineChanged?: boolean;
  riskAdded?: boolean;
  sourceTrustChanged?: boolean;
  profileChanged?: boolean;
  duplicateFound?: boolean;
  valueChanged?: boolean;
  eligibilityChanged?: boolean;
  priceChanged?: boolean;
  agedDays?: number;
}

export function detectRefreshReason(ctx: ScoreChangeContext): ScoreRefreshReason {
  if (ctx.deadlineChanged) return "DEADLINE_CHANGED";
  if (ctx.riskAdded) return "RISK_ADDED";
  if (ctx.sourceTrustChanged) return "SOURCE_TRUST_CHANGED";
  if (ctx.profileChanged) return "PROFILE_CHANGED";
  if (ctx.duplicateFound) return "DUPLICATE_FOUND";
  if (ctx.valueChanged) return "VALUE_CHANGED";
  if (ctx.eligibilityChanged) return "ELIGIBILITY_CHANGED";
  if (ctx.priceChanged) return "PRICE_CHANGED";
  if (ctx.agedDays != null && ctx.agedDays >= 30) return "AGED";
  return "MANUAL";
}

export function buildScoreChangeExplanation(
  reason: ScoreRefreshReason,
  previousScore: number,
  newScore: number
): string {
  const delta = newScore - previousScore;
  const direction = delta > 0 ? "increased" : delta < 0 ? "decreased" : "unchanged";
  const reasonLabels: Record<ScoreRefreshReason, string> = {
    DEADLINE_CHANGED: "deadline change",
    RISK_ADDED: "new risk flags",
    SOURCE_TRUST_CHANGED: "source trust update",
    PROFILE_CHANGED: "profile change",
    DUPLICATE_FOUND: "duplicate detection",
    VALUE_CHANGED: "value estimate change",
    ELIGIBILITY_CHANGED: "eligibility update",
    PRICE_CHANGED: "price change",
    AGED: "opportunity aging",
    MANUAL: "manual refresh",
  };
  return `Score ${direction} from ${previousScore} to ${newScore} due to ${reasonLabels[reason]}.`;
}

export function shouldNotifyScoreChange(previousScore: number, newScore: number): {
  notify: boolean;
  type: "SCORE_IMPROVED" | "SCORE_DROPPED" | null;
} {
  const delta = newScore - previousScore;
  if (delta >= 5) return { notify: true, type: "SCORE_IMPROVED" };
  if (delta <= -5) return { notify: true, type: "SCORE_DROPPED" };
  return { notify: false, type: null };
}
