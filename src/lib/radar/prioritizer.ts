import { rankForUser } from "@/lib/ranking/engine";
import type { RankableOpportunityInput } from "@/lib/ranking/types";
import type { AlertPriorityInput, AlertPriorityResult } from "./types";
import type { ChangeSeverity } from "./types";
import { CHANGE_SEVERITY_ORDER } from "./types";

function toCanonicalInput(input: AlertPriorityInput): RankableOpportunityInput {
  const now = new Date();
  const deadline =
    input.deadlineDays == null
      ? null
      : new Date(now.getTime() + input.deadlineDays * 24 * 60 * 60 * 1000);

  return {
    id: "radar-event",
    title: "Radar change",
    category: "GRANTS",
    estimatedValue: input.estimatedValue,
    effortLevel: "MEDIUM",
    deadline,
    createdAt: now,
    updatedAt: now,
    lootScore: input.lootScore,
    matchScore: input.profileMatch,
    confidenceScore: input.confidence,
    projectRelevance: input.projectRelevance,
    userPreferenceScore: input.goalRelevance,
    sourceTrustLevel: input.sourceTrust >= 90 ? "VERIFIED" : input.sourceTrust >= 70 ? "HIGH" : "MEDIUM",
    radarChangeSeverity: input.changeSeverity,
  };
}

/** Uses canonical ranking engine with RADAR context */
export function prioritizeAlert(input: AlertPriorityInput): AlertPriorityResult {
  const [result] = rankForUser({
    userId: "adapter",
    opportunities: [toCanonicalInput(input)],
    options: { context: "RADAR" },
  });

  const factors = Object.values(result!.factors)
    .filter(Boolean)
    .map((f) => ({
    name: f!.label,
    score: f!.normalized,
    explanation: f!.explanation,
  }));

  let recommendation = "Review when convenient";
  if (result!.rankScore >= 85) recommendation = "Review immediately — high-impact change";
  else if (result!.rankScore >= 70) recommendation = "Worth reviewing today";
  else if (result!.rankScore >= 50) recommendation = "Add to your review queue";

  const topFactor = factors.sort((a, b) => b.score - a.score)[0];

  return {
    score: result!.rankScore,
    factors,
    recommendation: topFactor
      ? `${recommendation} (${topFactor.name}: ${topFactor.explanation})`
      : recommendation,
  };
}

export function rankAlerts<T extends { priorityScore: number; severity?: ChangeSeverity }>(
  alerts: T[],
): T[] {
  return [...alerts].sort((a, b) => {
    const sevA = a.severity ? CHANGE_SEVERITY_ORDER[a.severity] : 5;
    const sevB = b.severity ? CHANGE_SEVERITY_ORDER[b.severity] : 5;
    if (sevA !== sevB) return sevA - sevB;
    return b.priorityScore - a.priorityScore;
  });
}

export function shouldSuppressDuplicate(
  eventTitle: string,
  recentTitles: string[],
  windowHours = 24,
): boolean {
  return recentTitles.includes(eventTitle);
}
