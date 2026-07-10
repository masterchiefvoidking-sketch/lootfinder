import type { AnalystInput, ConfidenceFactor, ConfidenceLevel } from "./types";

export function calculateConfidence(input: AnalystInput): {
  score: number;
  level: ConfidenceLevel;
  factors: ConfidenceFactor[];
} {
  const factors: ConfidenceFactor[] = [];

  // Data completeness
  let dataScore = 0;
  const dataChecks: [boolean, string][] = [
    [!!input.summary?.trim(), "summary"],
    [!!input.eligibility?.trim(), "eligibility criteria"],
    [!!input.locationLimits?.trim(), "location limits"],
    [!!input.sourceUrl, "source URL"],
    [input.deadline != null, "deadline"],
    [input.estimatedValue > 0, "estimated value"],
  ];
  for (const [ok, field] of dataChecks) {
    if (ok) dataScore += 1;
    else factors.push({ factor: "Data completeness", score: 0, maxScore: 1, note: `Missing: ${field}` });
  }
  factors.push({
    factor: "Data completeness",
    score: dataScore,
    maxScore: 6,
    note: `${dataScore}/6 key fields present`,
  });

  // Source quality
  let sourceScore = 0;
  if (input.isOfficialSource) sourceScore += 3;
  if (input.hasVerifiedOrg) sourceScore += 2;
  if (input.source?.isVerified) sourceScore += 2;
  if (input.source?.trustLevel === "VERIFIED") sourceScore += 2;
  else if (input.source?.trustLevel === "HIGH") sourceScore += 1;
  if (input.sourceUrl) sourceScore += 1;
  sourceScore = Math.min(10, sourceScore);
  factors.push({
    factor: "Source quality",
    score: sourceScore,
    maxScore: 10,
    note: input.isOfficialSource ? "Official or verified source indicators present" : "Source verification limited",
  });

  // Verification status
  const verifyScore = input.riskFlags.length === 0 ? 8 : Math.max(0, 8 - input.riskFlags.length * 2);
  factors.push({
    factor: "Verification status",
    score: verifyScore,
    maxScore: 10,
    note:
      input.riskFlags.length === 0
        ? "No risk flags detected"
        : `${input.riskFlags.length} risk flag(s) require review`,
  });

  // Freshness
  let freshScore = 5;
  if (input.deadline) {
    const days = (input.deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (days < 0) freshScore = 2;
    else if (days <= 7) freshScore = 9;
    else if (days <= 30) freshScore = 7;
    else freshScore = 6;
  }
  const ageDays = (Date.now() - input.createdAt.getTime()) / (1000 * 60 * 60 * 24);
  if (ageDays > 90) freshScore = Math.min(freshScore, 4);
  factors.push({
    factor: "Freshness",
    score: freshScore,
    maxScore: 10,
    note: input.deadline
      ? `Deadline ${input.deadline.toLocaleDateString()}`
      : "No deadline — freshness uncertain",
  });

  // Eligibility certainty
  const eligScore = input.eligibility.trim().length > 50 ? 8 : input.eligibility.trim().length > 10 ? 5 : 2;
  factors.push({
    factor: "Eligibility certainty",
    score: eligScore,
    maxScore: 10,
    note:
      eligScore >= 8
        ? "Detailed eligibility criteria provided"
        : eligScore >= 5
          ? "Partial eligibility information"
          : "Eligibility largely unknown",
  });

  // Market certainty (value reasonableness)
  let marketScore = 7;
  if (input.scamRisk >= 7) marketScore = 2;
  else if (input.estimatedValue > 100000 && !input.isOfficialSource) marketScore = 3;
  else if (input.upfrontCost > input.estimatedValue * 0.1) marketScore = 4;
  factors.push({
    factor: "Market certainty",
    score: marketScore,
    maxScore: 10,
    note:
      marketScore >= 7
        ? "Value claim appears reasonable for category"
        : "Value or cost structure needs verification",
  });

  const totalPossible = factors.reduce((s, f) => s + f.maxScore, 0);
  const totalScore = factors.reduce((s, f) => s + f.score, 0);
  const score = Math.round((totalScore / totalPossible) * 100);

  const level: ConfidenceLevel = score >= 75 ? "high" : score >= 50 ? "medium" : "low";

  return { score, level, factors };
}
