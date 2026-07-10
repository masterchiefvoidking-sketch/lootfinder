import type { MissingInfoItem, OpportunityHealth } from "./types";
import { CHECKABLE_FIELDS } from "./types";

export function identifyMissingInfo(opp: {
  deadline?: Date | null;
  estimatedValue?: number;
  eligibility?: string;
  sourceUrl?: string | null;
  summary?: string;
}): MissingInfoItem[] {
  const missing: MissingInfoItem[] = [];

  if (!opp.deadline) {
    missing.push({ field: "deadline", label: "Application deadline", impact: "Cannot assess urgency" });
  }
  if (!opp.estimatedValue || opp.estimatedValue === 0) {
    missing.push({ field: "estimatedValue", label: "Funding availability", impact: "Value is unknown — reduces confidence" });
  }
  if (!opp.eligibility?.trim()) {
    missing.push({ field: "eligibility", label: "Eligibility criteria", impact: "Cannot confirm you qualify" });
  }
  if (!opp.sourceUrl) {
    missing.push({ field: "contactInfo", label: "Official source link", impact: "Cannot verify primary source" });
  }
  if (!opp.summary?.trim()) {
    missing.push({ field: "programStatus", label: "Program details", impact: "Limited information available" });
  }

  return missing;
}

export function calculateCompleteness(opp: {
  deadline?: Date | null;
  estimatedValue?: number;
  eligibility?: string;
  sourceUrl?: string | null;
  summary?: string;
}): number {
  const total = CHECKABLE_FIELDS.length;
  const missing = identifyMissingInfo(opp).length;
  return Math.round(((total - missing) / total) * 100);
}

export function calculateOpportunityHealth(input: {
  confidenceScore: number;
  completeness: number;
  freshnessScore: number;
  sourceReliability: number;
  missingCount: number;
  openQuestions: number;
  recentChanges: number;
}): OpportunityHealth {
  const verificationQuality = input.confidenceScore;
  const freshness = Math.max(0, 100 - input.freshnessScore);
  const missingPenalty = Math.min(30, input.missingCount * 5);
  const changePenalty = Math.min(15, input.recentChanges * 3);

  const overallHealth = Math.round(
    verificationQuality * 0.3 +
    input.completeness * 0.25 +
    freshness * 0.2 +
    input.sourceReliability * 0.15 +
    (100 - missingPenalty - changePenalty) * 0.1,
  );

  return {
    verificationQuality,
    completeness: input.completeness,
    freshness,
    sourceReliability: input.sourceReliability,
    missingInfoCount: input.missingCount,
    openQuestionCount: input.openQuestions,
    recentChangeCount: input.recentChanges,
    overallHealth: Math.min(100, Math.max(0, overallHealth)),
  };
}

export function healthLabel(score: number): string {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  if (score >= 20) return "Poor";
  return "Critical";
}
