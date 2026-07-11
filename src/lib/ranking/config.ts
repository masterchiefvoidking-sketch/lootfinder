import type { RankingContext } from "./types";

export type ContextWeights = {
  lootQuality: number;
  profileMatch: number;
  verificationConfidence: number;
  urgency: number;
  projectRelevance: number;
  sourceTrust: number;
  userPreference: number;
  freshness: number;
  queryRelevance?: number;
  businessWealth?: number;
};

export const CONTEXT_WEIGHTS: Record<RankingContext, ContextWeights> = {
  DISCOVERY: {
    lootQuality: 0.25,
    profileMatch: 0.3,
    verificationConfidence: 0.15,
    urgency: 0.1,
    projectRelevance: 0.05,
    sourceTrust: 0.05,
    userPreference: 0.05,
    freshness: 0.05,
  },
  SEARCH: {
    lootQuality: 0.2,
    profileMatch: 0.25,
    verificationConfidence: 0.15,
    urgency: 0.08,
    projectRelevance: 0.04,
    sourceTrust: 0.05,
    userPreference: 0.03,
    freshness: 0.05,
    queryRelevance: 0.15,
  },
  DASHBOARD: {
    lootQuality: 0.22,
    profileMatch: 0.22,
    verificationConfidence: 0.12,
    urgency: 0.18,
    projectRelevance: 0.08,
    sourceTrust: 0.06,
    userPreference: 0.07,
    freshness: 0.05,
  },
  COMMAND_CENTER: {
    lootQuality: 0.18,
    profileMatch: 0.18,
    verificationConfidence: 0.12,
    urgency: 0.22,
    projectRelevance: 0.12,
    sourceTrust: 0.06,
    userPreference: 0.05,
    freshness: 0.07,
  },
  EXECUTIVE: {
    lootQuality: 0.29,
    profileMatch: 0.12,
    verificationConfidence: 0.1,
    urgency: 0.18,
    projectRelevance: 0.1,
    sourceTrust: 0.08,
    userPreference: 0.05,
    freshness: 0.08,
  },
  RADAR: {
    lootQuality: 0.18,
    profileMatch: 0.15,
    verificationConfidence: 0.13,
    urgency: 0.18,
    projectRelevance: 0.08,
    sourceTrust: 0.08,
    userPreference: 0.05,
    freshness: 0.15,
  },
  PROJECT: {
    lootQuality: 0.18,
    profileMatch: 0.15,
    verificationConfidence: 0.1,
    urgency: 0.15,
    projectRelevance: 0.25,
    sourceTrust: 0.07,
    userPreference: 0.05,
    freshness: 0.05,
  },
  BUSINESS_WEALTH: {
    lootQuality: 0.15,
    profileMatch: 0.18,
    verificationConfidence: 0.1,
    urgency: 0.12,
    projectRelevance: 0.1,
    sourceTrust: 0.05,
    userPreference: 0.05,
    freshness: 0.05,
    businessWealth: 0.2,
  },
};

export const RADAR_SEVERITY_BOOST: Record<string, number> = {
  CRITICAL: 15,
  IMPORTANT: 10,
  USEFUL: 5,
  MINOR: 0,
  INFORMATIONAL: 0,
  IGNORE: -30,
};

export const BAND_THRESHOLDS: { band: import("./types").RankingBand; min: number }[] = [
  { band: "CRITICAL", min: 90 },
  { band: "TOP_PRIORITY", min: 80 },
  { band: "HIGH", min: 65 },
  { band: "MEDIUM", min: 45 },
  { band: "LOW", min: 25 },
];

export function validateContextWeights(): string[] {
  const errors: string[] = [];
  for (const [context, weights] of Object.entries(CONTEXT_WEIGHTS)) {
    const total = Object.values(weights).reduce((s, w) => s + (w ?? 0), 0);
    if (Math.abs(total - 1) > 0.001) {
      errors.push(`${context} weights sum to ${total.toFixed(3)}, expected 1.0`);
    }
  }
  return errors;
}

export function getContextWeights(context: RankingContext): ContextWeights {
  return CONTEXT_WEIGHTS[context];
}
