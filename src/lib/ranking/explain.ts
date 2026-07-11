import type { RankingAdjustment, RankingBand, UserRankingResult } from "./types";
import type { ComputedFactors } from "./factors";
import { BAND_THRESHOLDS } from "./config";

export function rankBandFromScore(score: number, suppressed: boolean): RankingBand {
  if (suppressed) return "SUPPRESSED";
  for (const { band, min } of BAND_THRESHOLDS) {
    if (score >= min) return band;
  }
  return "LOW";
}

export function buildRankingExplanation(
  factors: ComputedFactors,
  rankScore: number,
  rankBand: RankingBand,
  boosts: RankingAdjustment[],
  penalties: RankingAdjustment[],
  suppressed: boolean,
  suppressionReason?: string,
): Pick<UserRankingResult, "reasons" | "warnings" | "missingInputs"> {
  const reasons: string[] = [];
  const warnings: string[] = [];

  if (suppressed && suppressionReason) {
    warnings.push(`Suppressed: ${suppressionReason}`);
    return { reasons, warnings, missingInputs: factors.missingInputs };
  }

  const rankedFactors = [
    factors.profileMatch,
    factors.lootQuality,
    factors.urgency,
    factors.verificationConfidence,
    factors.projectRelevance,
    factors.businessWealth,
    factors.queryRelevance,
  ]
    .filter(Boolean)
    .sort((a, b) => b!.contribution - a!.contribution)
    .slice(0, 3);

  for (const f of rankedFactors) {
    if (f && f.normalized >= 60) reasons.push(f.explanation);
  }

  for (const p of penalties) warnings.push(p.explanation);
  for (const b of boosts) {
    if (b.delta > 0) reasons.push(b.explanation);
  }

  if (factors.profileMatch.normalized < 40) {
    warnings.push("Weak profile match — verify eligibility before acting");
  }
  if (factors.verificationConfidence.normalized < 45) {
    warnings.push("Verification confidence is limited");
  }
  if (rankBand === "CRITICAL" || rankBand === "TOP_PRIORITY") {
    reasons.unshift(`Ranked ${rankBand.replace(/_/g, " ").toLowerCase()} (${rankScore})`);
  }

  return { reasons, warnings, missingInputs: factors.missingInputs };
}

export function primaryRankReason(result: UserRankingResult): string {
  if (result.suppressed) return result.suppressionReason ?? "Suppressed";
  if (result.reasons.length > 0) return result.reasons[0]!;
  return `Rank score ${result.rankScore}`;
}

export function formatRankSummary(result: UserRankingResult, lootScore: number): string {
  const parts = [primaryRankReason(result)];
  if (lootScore > 0) parts.push(`Loot Score: ${lootScore}`);
  return parts.join(" · ");
}
