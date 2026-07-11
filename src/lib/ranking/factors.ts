import type { RankingFactorResult } from "./types";
import {
  normalizeFreshness,
  normalizeQueryRelevance,
  normalizeScore0to100,
  normalizeTrustLevel,
} from "./normalize";
import { calculateUrgency } from "./urgency";
import type { RankableOpportunityInput } from "./types";

function factor(
  label: string,
  raw: number | null,
  normalized: number,
  weight: number,
  explanation: string,
): RankingFactorResult {
  return {
    raw,
    normalized,
    weight,
    contribution: Math.round(normalized * weight * 100) / 100,
    label,
    explanation,
  };
}

export interface ComputedFactors {
  lootQuality: RankingFactorResult;
  profileMatch: RankingFactorResult;
  verificationConfidence: RankingFactorResult;
  urgency: RankingFactorResult;
  projectRelevance: RankingFactorResult;
  sourceTrust: RankingFactorResult;
  userPreference: RankingFactorResult;
  freshness: RankingFactorResult;
  businessWealth?: RankingFactorResult;
  queryRelevance?: RankingFactorResult;
  missingInputs: string[];
}

export function computeFactors(
  opp: RankableOpportunityInput,
  weights: Record<string, number>,
  query?: string,
  now = new Date(),
): ComputedFactors {
  const missingInputs: string[] = [];

  const lootNorm = normalizeScore0to100(opp.lootScore);
  const matchNorm = normalizeScore0to100(opp.matchScore);
  if (opp.matchScore === 0) missingInputs.push("Profile match not computed");

  const trustNorm = normalizeTrustLevel(opp.sourceTrustLevel);
  const confidenceRaw = opp.confidenceScore ?? null;
  let verificationNorm = confidenceRaw != null ? normalizeScore0to100(confidenceRaw) : trustNorm;
  if (confidenceRaw == null) missingInputs.push("Verification confidence unavailable");
  if ((opp.conflictCount ?? 0) > 0) {
    verificationNorm = Math.max(0, verificationNorm - Math.min(30, (opp.conflictCount ?? 0) * 10));
  }
  if (opp.verificationFreshness != null) {
    verificationNorm = Math.round((verificationNorm + normalizeScore0to100(opp.verificationFreshness)) / 2);
  }

  const urgencyResult = calculateUrgency(opp.deadline, now);
  const projectNorm = normalizeScore0to100(opp.projectRelevance ?? 20, 20);
  const prefNorm = normalizeScore0to100(opp.userPreferenceScore ?? 50, 50);
  const freshNorm = normalizeFreshness(opp.updatedAt, now);
  const businessNorm = normalizeScore0to100(opp.businessWealthScore ?? 40, 40);

  const queryRaw = normalizeQueryRelevance(opp.title, query);
  const queryNorm = queryRaw != null ? queryRaw : 0;

  const factors: ComputedFactors = {
    lootQuality: factor(
      "Loot Score",
      opp.lootScore,
      lootNorm,
      weights.lootQuality ?? 0,
      `Loot Score ${opp.lootScore}/100`,
    ),
    profileMatch: factor(
      "Profile Match",
      opp.matchScore,
      matchNorm,
      weights.profileMatch ?? 0,
      opp.matchLabel
        ? `${opp.matchLabel} (${opp.matchScore}%)`
        : `Profile match ${opp.matchScore}%`,
    ),
    verificationConfidence: factor(
      "Verification Confidence",
      confidenceRaw,
      verificationNorm,
      weights.verificationConfidence ?? 0,
      confidenceRaw != null
        ? `Confidence ${confidenceRaw}%`
        : `Source trust: ${opp.sourceTrustLevel ?? "unknown"}`,
    ),
    urgency: factor(
      "Urgency",
      urgencyResult.daysUntil,
      urgencyResult.score,
      weights.urgency ?? 0,
      urgencyResult.explanation,
    ),
    projectRelevance: factor(
      "Project Relevance",
      opp.projectRelevance ?? null,
      projectNorm,
      weights.projectRelevance ?? 0,
      (opp.projectRelevance ?? 0) >= 70
        ? "Linked to active project"
        : "Limited project linkage",
    ),
    sourceTrust: factor(
      "Source Trust",
      null,
      trustNorm,
      weights.sourceTrust ?? 0,
      `Source trust: ${opp.sourceTrustLevel ?? "MEDIUM"}`,
    ),
    userPreference: factor(
      "User Preference",
      opp.userPreferenceScore ?? null,
      prefNorm,
      weights.userPreference ?? 0,
      opp.userPreferenceScore != null
        ? `Preference signal ${opp.userPreferenceScore}`
        : "Neutral preference signal",
    ),
    freshness: factor(
      "Freshness",
      null,
      freshNorm,
      weights.freshness ?? 0,
      freshNorm >= 70 ? "Recently updated" : "Older update",
    ),
    missingInputs,
  };

  if (weights.businessWealth && weights.businessWealth > 0) {
    factors.businessWealth = factor(
      "Business Wealth",
      opp.businessWealthScore ?? null,
      businessNorm,
      weights.businessWealth,
      opp.businessWealthExplanation ?? `Business relevance ${opp.businessWealthScore ?? 40}%`,
    );
    if (opp.businessWealthScore == null) missingInputs.push("business wealth signals");
  }

  if (weights.queryRelevance && weights.queryRelevance > 0) {
    factors.queryRelevance = factor(
      "Query Relevance",
      queryRaw,
      queryNorm,
      weights.queryRelevance,
      queryRaw != null && queryRaw >= 70
        ? "Strong query match"
        : query
          ? "Weak query match"
          : "No search query",
    );
  }

  return factors;
}

export function weightedRankScore(factors: ComputedFactors): number {
  const parts = [
    factors.lootQuality,
    factors.profileMatch,
    factors.verificationConfidence,
    factors.urgency,
    factors.projectRelevance,
    factors.sourceTrust,
    factors.userPreference,
    factors.freshness,
    factors.queryRelevance,
  ].filter(Boolean) as RankingFactorResult[];

  const weightSum = parts.reduce((s, p) => s + p.weight, 0);
  if (weightSum <= 0) return 0;
  const score = parts.reduce((s, p) => s + p.normalized * p.weight, 0) / weightSum;
  return Math.min(100, Math.max(0, Math.round(score)));
}
