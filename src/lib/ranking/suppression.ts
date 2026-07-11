import type { RankableOpportunityInput, RankingContext } from "./types";
import { isExpired } from "./urgency";

export interface SuppressionDecision {
  suppressed: boolean;
  reason?: string;
}

export function evaluateSuppression(
  opp: RankableOpportunityInput,
  context: RankingContext,
  now = new Date(),
): SuppressionDecision {
  if (opp.isSyntheticDemo) {
    return { suppressed: true, reason: "Synthetic demo record" };
  }
  if (opp.isArchived) {
    return { suppressed: true, reason: "Archived opportunity" };
  }
  if (opp.isExcludedCategory) {
    return { suppressed: true, reason: "Category excluded in preferences" };
  }
  if (opp.isExcludedSource) {
    return { suppressed: true, reason: "Source excluded in preferences" };
  }
  if (opp.confirmedIneligible) {
    return { suppressed: true, reason: "Confirmed ineligible for your profile" };
  }
  if ((opp.scamRisk ?? 0) >= 8 || opp.riskLevel === "CRITICAL") {
    return { suppressed: true, reason: "High scam or critical risk" };
  }
  if (opp.pipelineStatus === "ARCHIVED") {
    return { suppressed: true, reason: "Pipeline archived" };
  }

  const expired = isExpired(opp.deadline, now);
  if (expired && context !== "COMMAND_CENTER" && context !== "EXECUTIVE") {
    return { suppressed: true, reason: "Expired deadline" };
  }

  if (opp.radarChangeSeverity === "IGNORE") {
    return { suppressed: true, reason: "Radar change marked as ignorable" };
  }

  return { suppressed: false };
}
