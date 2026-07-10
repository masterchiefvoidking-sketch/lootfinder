import type {
  AnalystInput,
  RecommendationAction,
  ConfidenceLevel,
} from "./types";
import type { ProfileMatchResult } from "@/lib/matching";

export function deriveRecommendation(
  input: AnalystInput,
  confidenceScore: number,
  confidenceLevel: ConfidenceLevel,
  profileMatch?: ProfileMatchResult
): { action: RecommendationAction; reasoning: string; nextAction: string } {
  const criticalRisks = input.riskFlags.filter(
    (f) => f.severity === "CRITICAL" || f.severity === "HIGH"
  );
  const scamIndicators =
    input.scamRisk >= 7 ||
    input.fakeGrantLanguage ||
    input.requiresUpfrontFee ||
    criticalRisks.length >= 2;

  if (scamIndicators || input.lootScore < 30) {
    return {
      action: "SKIP",
      reasoning: `Elevated risk indicators (${criticalRisks.length} serious flags, scam risk ${input.scamRisk}/10). Available data suggests this may not be worth pursuing.`,
      nextAction: "Archive or report if fraudulent. Do not pay upfront fees.",
    };
  }

  if (confidenceLevel === "low") {
    return {
      action: "RESEARCH_FURTHER",
      reasoning: `Confidence is low (${confidenceScore}%) due to missing or unverified information. Acting now would require assumptions.`,
      nextAction: "Gather official documentation, verify source URL, and confirm eligibility before investing time.",
    };
  }

  const matchScore = profileMatch?.matchScore ?? 50;
  const goodScore = input.lootScore >= 75;
  const goodMatch = matchScore >= 75;

  if (goodScore && goodMatch && confidenceScore >= 70 && input.riskLevel === "LOW") {
    const daysToDeadline = input.deadline
      ? (input.deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      : null;
    if (daysToDeadline != null && daysToDeadline <= 7 && daysToDeadline > 0) {
      return {
        action: "APPLY_NOW",
        reasoning: `Strong loot score (${input.lootScore}), strong profile fit (${matchScore}%), and deadline within ${Math.ceil(daysToDeadline)} days. Confidence: ${confidenceScore}%.`,
        nextAction: input.recommendedAction || "Begin application using the mission checklist.",
      };
    }
    if (daysToDeadline == null || daysToDeadline > 7) {
      return {
        action: "APPLY_NOW",
        reasoning: `Strong score (${input.lootScore}) and profile fit (${matchScore}%) with acceptable confidence (${confidenceScore}%).`,
        nextAction: "Move to Applying stage and work through the checklist.",
      };
    }
  }

  if (input.lootScore >= 60 && matchScore >= 60) {
    return {
      action: "RESEARCH_FURTHER",
      reasoning: `Moderate potential (score ${input.lootScore}, match ${matchScore}%) but key details should be verified before committing effort.`,
      nextAction: "Complete verification steps in the analyst report and checklist.",
    };
  }

  if (input.deadline) {
    const days = (input.deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (days > 30) {
      return {
        action: "WAIT",
        reasoning: `Deadline is ${Math.ceil(days)} days away. Higher-priority opportunities may deserve attention first.`,
        nextAction: "Set a reminder and revisit when closer to deadline or when more data is available.",
      };
    }
    if (days > 7) {
      return {
        action: "MONITOR",
        reasoning: "Moderate timeline — worth tracking but not urgent based on current scores.",
        nextAction: "Add to watchlist and monitor for changes in terms or competing options.",
      };
    }
  }

  if (matchScore < 50 || input.lootScore < 50) {
    return {
      action: "COMPARE_ALTERNATIVES",
      reasoning: `Below-average fit (match ${matchScore}%) or score (${input.lootScore}). Other opportunities may offer better return on effort.`,
      nextAction: "Use the comparison tool to evaluate alternatives before proceeding.",
    };
  }

  return {
    action: "MONITOR",
    reasoning: `Mixed signals — score ${input.lootScore}, match ${matchScore}%, confidence ${confidenceScore}%.`,
    nextAction: "Keep on watchlist and re-analyze when new information is available.",
  };
}

export function isWorthYourTime(
  input: AnalystInput,
  recommendation: RecommendationAction,
  matchScore?: number
): { worth: boolean; reasoning: string } {
  if (recommendation === "SKIP") {
    return { worth: false, reasoning: "Risk and score signals suggest your time is better spent elsewhere." };
  }
  if (recommendation === "APPLY_NOW") {
    return { worth: true, reasoning: "Favorable score, fit, and confidence based on available data." };
  }
  const timeCost = input.estimatedTimeMinutes;
  const valuePerHour = timeCost > 0 ? (input.estimatedValue / (timeCost / 60)) : 0;
  if (valuePerHour >= 100 && (matchScore ?? 0) >= 50) {
    return {
      worth: true,
      reasoning: `Estimated ${Math.round(valuePerHour)}/hr value if successful — but success is not guaranteed.`,
    };
  }
  if (input.estimatedValue < 100 && input.effortLevel !== "MINIMAL") {
    return {
      worth: false,
      reasoning: "Low estimated value relative to effort required.",
    };
  }
  return {
    worth: true,
    reasoning: "Potentially worth investigating further, but verify before committing significant time.",
  };
}
