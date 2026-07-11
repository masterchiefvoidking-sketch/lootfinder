import type { AlertPriorityInput, AlertPriorityResult } from "./types";
import type { ChangeSeverity } from "./types";
import { CHANGE_SEVERITY_ORDER } from "./types";

const WEIGHTS = {
  lootScore: 0.15,
  profileMatch: 0.12,
  financialImpact: 0.15,
  deadline: 0.15,
  confidence: 0.1,
  projectRelevance: 0.08,
  sourceTrust: 0.08,
  historicalSuccess: 0.05,
  effort: 0.05,
  goalRelevance: 0.07,
};

const SEVERITY_BOOST: Record<ChangeSeverity, number> = {
  CRITICAL: 30,
  IMPORTANT: 20,
  USEFUL: 10,
  MINOR: 0,
  INFORMATIONAL: 0,
  IGNORE: -50,
};

export function prioritizeAlert(input: AlertPriorityInput): AlertPriorityResult {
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
              : 30;

  const valueScore = Math.min(100, (input.estimatedValue / 50000) * 100);
  const effortPenalty =
    input.estimatedEffortHours > 0
      ? Math.max(0, 100 - input.estimatedEffortHours * 10)
      : 70;

  const factors = [
    { name: "Loot Score", score: input.lootScore, explanation: `Quality: ${input.lootScore}/100` },
    { name: "Profile Match", score: input.profileMatch, explanation: `Fit: ${input.profileMatch}%` },
    { name: "Financial Impact", score: valueScore, explanation: `$${input.estimatedValue.toLocaleString()} potential` },
    { name: "Deadline", score: deadlineScore, explanation: input.deadlineDays != null ? `${input.deadlineDays} days` : "No deadline" },
    { name: "Confidence", score: input.confidence, explanation: `${input.confidence}% confidence` },
    { name: "Project Relevance", score: input.projectRelevance, explanation: `${input.projectRelevance}% linked` },
    { name: "Source Trust", score: input.sourceTrust, explanation: `Trust: ${input.sourceTrust}%` },
    { name: "Historical Success", score: input.historicalSuccess, explanation: `${input.historicalSuccess}% success rate` },
    { name: "Low Effort", score: effortPenalty, explanation: `${input.estimatedEffortHours}h estimated` },
    { name: "Goal Relevance", score: input.goalRelevance, explanation: `${input.goalRelevance}% goal match` },
  ];

  const baseScore = Math.round(
    factors.reduce((sum, f, i) => {
      const weight = Object.values(WEIGHTS)[i] ?? 0.1;
      return sum + f.score * weight;
    }, 0),
  );

  const score = Math.min(100, Math.max(0, baseScore + SEVERITY_BOOST[input.changeSeverity]));
  const topFactor = [...factors].sort((a, b) => b.score - a.score)[0];

  let recommendation = "Review when convenient";
  if (score >= 85) recommendation = "Review immediately — high-impact change";
  else if (score >= 70) recommendation = "Worth reviewing today";
  else if (score >= 50) recommendation = "Add to your review queue";

  return {
    score,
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
