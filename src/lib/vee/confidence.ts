import type { SourceConfidenceInput, SourceConfidenceResult } from "./types";

const WEIGHTS = {
  officialStatus: 0.25,
  historicalReliability: 0.2,
  updateFrequency: 0.15,
  completeness: 0.15,
  transparency: 0.15,
  brokenLinkRate: 0.1,
};

export function calculateSourceConfidence(input: SourceConfidenceInput): SourceConfidenceResult {
  const officialStatus = input.isOfficial ? 100 : input.isVerified ? 75 : 30;
  const historicalReliability =
    input.trustLevel === "VERIFIED" ? 95 :
    input.trustLevel === "HIGH" ? 80 :
    input.trustLevel === "MEDIUM" ? 60 : 35;
  const updateFrequency =
    input.updateFrequency === "DAILY" ? 95 :
    input.updateFrequency === "WEEKLY" ? 80 :
    input.updateFrequency === "MONTHLY" ? 60 : 40;
  const completeness = Math.min(100, input.opportunityCount * 10 + (input.hasUrl ? 20 : 0));
  const transparency = input.hasUrl ? 85 : 40;
  const brokenLinkPenalty = Math.min(100, input.brokenLinkRate * 20);

  const factors = [
    { name: "Official Status", score: officialStatus, explanation: input.isOfficial ? "Official government or verified org source" : "Not an official source" },
    { name: "Historical Reliability", score: historicalReliability, explanation: `Trust level: ${input.trustLevel}` },
    { name: "Update Frequency", score: updateFrequency, explanation: `Updates: ${input.updateFrequency}` },
    { name: "Completeness", score: completeness, explanation: `${input.opportunityCount} opportunities tracked` },
    { name: "Transparency", score: transparency, explanation: input.hasUrl ? "Public URL available" : "No public URL" },
    { name: "Link Health", score: 100 - brokenLinkPenalty, explanation: `${input.brokenLinkRate}% broken links` },
  ];

  const overallScore = Math.round(
    factors.reduce((sum, f, i) => sum + f.score * (Object.values(WEIGHTS)[i] ?? 0.1), 0),
  );

  const topFactor = [...factors].sort((a, b) => b.score - a.score)[0];

  return {
    overallScore: Math.min(100, Math.max(0, overallScore)),
    factors,
    explanation: topFactor ? `Confidence driven by ${topFactor.name}: ${topFactor.explanation}` : "Insufficient data",
  };
}

export function opportunityConfidence(
  evidenceConfidence: number,
  sourceConfidence: number,
  completeness: number,
  hasConflicts: boolean,
): number {
  let score = Math.round(evidenceConfidence * 0.4 + sourceConfidence * 0.35 + completeness * 0.25);
  if (hasConflicts) score = Math.round(score * 0.7);
  return Math.min(100, Math.max(0, score));
}
