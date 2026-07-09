import type { EffortLevel } from "@/generated/prisma/client";
import { estimateEase } from "./ease";
import { calculateRiskPenalties, totalPenaltyPoints } from "./penalties";
import { getScoreBand, getRecommendedAction } from "./bands";
import type { ScoringInput, ProfileMatchInput, ScoreBreakdown } from "./types";

export type { ScoringInput, ProfileMatchInput, ScoreBreakdown, RecommendedAction, ScoreAudit } from "./types";
export { getScoreLabel, getScoreColor, getScoreBand, SCORE_BANDS, RECOMMENDED_ACTION_LABELS } from "./bands";

const EFFORT_ORDER: Record<EffortLevel, number> = {
  MINIMAL: 0,
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  EXTREME: 4,
};

function clamp(value: number, min = 0, max = 10): number {
  return Math.max(min, Math.min(max, value));
}

function scoreValue(estimatedValue: number): number {
  if (estimatedValue <= 0) return 1;
  if (estimatedValue < 50) return 2;
  if (estimatedValue < 100) return 4;
  if (estimatedValue < 500) return 6;
  if (estimatedValue < 2000) return 8;
  if (estimatedValue < 10000) return 9;
  return 10;
}

function scoreTrustworthiness(isOfficialSource: boolean, hasVerifiedOrg: boolean, sourceUrl?: string | null): number {
  let score = 4;
  if (isOfficialSource) score += 3;
  if (hasVerifiedOrg) score += 2;
  if (sourceUrl) score += 1;
  return clamp(score);
}

function scoreUrgency(deadline: Date | null): { score: number; expired: boolean; missing: boolean } {
  if (!deadline) return { score: 4, expired: false, missing: true };
  const days = (deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (days < 0) return { score: 0, expired: true, missing: false };
  if (days <= 3) return { score: 10, expired: false, missing: false };
  if (days <= 7) return { score: 9, expired: false, missing: false };
  if (days <= 14) return { score: 7, expired: false, missing: false };
  if (days <= 30) return { score: 5, expired: false, missing: false };
  if (days <= 90) return { score: 3, expired: false, missing: false };
  return { score: 2, expired: false, missing: false };
}

function scoreLocation(
  locationLimits: string,
  profile?: ProfileMatchInput
): { score: number; assumptions: string[]; missingData: string[] } {
  const assumptions: string[] = [];
  const missingData: string[] = [];

  if (!locationLimits) {
    missingData.push("Location limits not specified");
    return { score: 5, assumptions, missingData };
  }

  if (!profile?.location) {
    missingData.push("No user location in profile");
    return { score: 5, assumptions, missingData };
  }

  const loc = locationLimits.toLowerCase();
  const userLoc = profile.location.toLowerCase();
  const userParts = userLoc.split(/[,\s]+/).filter(Boolean);

  if (loc.includes("nationwide") || loc.includes("all states") || loc.includes("united states")) {
    assumptions.push("Available nationwide — matches your location");
    return { score: 9, assumptions, missingData };
  }

  const matched = userParts.some((part) => part.length > 2 && loc.includes(part));
  if (matched) {
    assumptions.push("Location matches your area");
    return { score: 9, assumptions, missingData };
  }

  assumptions.push("Location may not match your area");
  return { score: 2, assumptions, missingData };
}

function scoreEligibilityMatch(
  eligibility: string,
  profile?: ProfileMatchInput
): { score: number; assumptions: string[]; missingData: string[] } {
  const assumptions: string[] = [];
  const missingData: string[] = [];

  if (!profile) {
    missingData.push("No user profile — eligibility match uses neutral baseline");
    return { score: 5, assumptions, missingData };
  }

  if (!eligibility || eligibility.trim().length < 10) {
    missingData.push("Eligibility requirements unclear");
    return { score: 4, assumptions, missingData };
  }

  let score = 5;
  const eligibilityLower = eligibility.toLowerCase();
  const tags = profile.grantEligibilityTags.map((t) => t.toLowerCase());
  const matchedTags = tags.filter((t) => eligibilityLower.includes(t));

  if (matchedTags.length > 0) {
    score += Math.min(4, matchedTags.length * 2);
    assumptions.push(`Eligibility tags match: ${matchedTags.join(", ")}`);
  } else if (tags.length > 0) {
    score -= 1;
    assumptions.push("No eligibility tag overlap found");
  }

  const maxEffort = EFFORT_ORDER[profile.maxEffortLevel];
  return { score: clamp(score), assumptions, missingData };
}

function scoreBusinessRelevance(
  opportunity: ScoringInput,
  profile?: ProfileMatchInput
): { score: number; assumptions: string[] } {
  const assumptions: string[] = [];
  if (!profile) return { score: 5, assumptions };

  let score = 5;
  const text = `${opportunity.summary} ${opportunity.title ?? ""} ${opportunity.eligibility}`.toLowerCase();

  if (profile.businessType && text.includes(profile.businessType.toLowerCase())) {
    score += 2;
    assumptions.push(`Relevant to your business: ${profile.businessType}`);
  }
  if (profile.industry && text.includes(profile.industry.toLowerCase())) {
    score += 2;
    assumptions.push(`Matches your industry: ${profile.industry}`);
  }

  const businessCategories = ["GRANTS", "BUSINESS_FUNDING", "LOANS", "LOCAL_PROGRAMS", "TAX_CREDITS"];
  if (businessCategories.includes(opportunity.category) && profile.businessType) {
    score += 1;
  }

  if (opportunity.category === "TOOLS_EQUIPMENT" || opportunity.category === "CONTRACTOR_SUPPLIES") {
    const needs = [...profile.equipmentNeeds, ...profile.constructionInterests];
    const matched = needs.filter((n) => text.includes(n.toLowerCase()));
    if (matched.length > 0) {
      score += 2;
      assumptions.push(`Matches equipment/construction interests: ${matched.join(", ")}`);
    }
  }

  if (opportunity.category === "VEHICLES_TRAILERS") {
    const matched = profile.vehicleNeeds.filter((n) => text.includes(n.toLowerCase()));
    if (matched.length > 0) {
      score += 2;
      assumptions.push(`Matches vehicle needs: ${matched.join(", ")}`);
    }
  }

  return { score: clamp(score), assumptions };
}

function scorePaperwork(paperworkBurden: number): number {
  return clamp(11 - paperworkBurden);
}

function scoreBurden(contractBurden: number): number {
  return clamp(11 - contractBurden);
}

function scoreUpfront(upfrontCost: number, estimatedValue: number): number {
  if (upfrontCost <= 0) return 10;
  const ratio = upfrontCost / Math.max(estimatedValue, 1);
  if (ratio > 0.5) return 1;
  if (ratio > 0.25) return 3;
  if (ratio > 0.1) return 5;
  if (ratio > 0.05) return 7;
  return 9;
}

function scoreScam(scamRisk: number): number {
  return clamp(11 - scamRisk);
}

function scoreRepeat(repeatability: number): number {
  return clamp(repeatability);
}

function scoreCompetition(competitionLevel: number): number {
  return clamp(11 - competitionLevel);
}

export function calculateLootScore(
  opportunity: ScoringInput,
  profile?: ProfileMatchInput
): ScoreBreakdown {
  const easeResult = estimateEase(opportunity.effortLevel, opportunity.paperworkBurden, opportunity.category);
  const valueScore = scoreValue(opportunity.estimatedValue);
  const easeScore = easeResult.score;
  const legitimacyScore = scoreTrustworthiness(
    opportunity.isOfficialSource,
    opportunity.hasVerifiedOrg,
    opportunity.sourceUrl
  );
  const urgencyResult = scoreUrgency(opportunity.deadline);
  const urgencyScore = urgencyResult.expired ? 0 : urgencyResult.score;
  const locationResult = scoreLocation(opportunity.locationLimits, profile);
  const locationScore = locationResult.score;
  const eligibilityResult = scoreEligibilityMatch(opportunity.eligibility, profile);
  const matchScore = eligibilityResult.score;
  const businessResult = scoreBusinessRelevance(opportunity, profile);
  const businessRelevanceScore = businessResult.score;
  const competitionScore = scoreCompetition(opportunity.competitionLevel);
  const paperworkScore = scorePaperwork(opportunity.paperworkBurden);
  const burdenScore = scoreBurden(opportunity.contractBurden);
  const upfrontScore = scoreUpfront(opportunity.upfrontCost, opportunity.estimatedValue);
  const scamScore = scoreScam(opportunity.scamRisk);
  const repeatScore = scoreRepeat(opportunity.repeatability);

  const weights = {
    value: 1.6,
    ease: 1.4,
    trust: 1.5,
    urgency: 0.9,
    eligibility: 1.3,
    location: 1.1,
    business: 1.2,
    competition: 0.6,
    paperwork: 0.8,
    burden: 0.7,
    upfront: 1.1,
    scam: 1.4,
    repeat: 0.5,
  };

  const weightedSum =
    valueScore * weights.value +
    easeScore * weights.ease +
    legitimacyScore * weights.trust +
    urgencyScore * weights.urgency +
    matchScore * weights.eligibility +
    locationScore * weights.location +
    businessRelevanceScore * weights.business +
    competitionScore * weights.competition +
    paperworkScore * weights.paperwork +
    burdenScore * weights.burden +
    upfrontScore * weights.upfront +
    scamScore * weights.scam +
    repeatScore * weights.repeat;

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
  let baseScore = Math.round((weightedSum / totalWeight) * 10);

  // Low-value opportunities cannot score "Strong" regardless of ease
  if (valueScore <= 2) baseScore = Math.min(baseScore, 45);
  else if (valueScore <= 4) baseScore = Math.min(baseScore, 59);

  const riskPenalties = calculateRiskPenalties(opportunity);
  const riskPenaltyTotal = totalPenaltyPoints(riskPenalties);
  const totalScore = clamp(baseScore - Math.round(riskPenaltyTotal * 0.5), 0, 100);

  const band = getScoreBand(totalScore);
  const hasCriticalRisk = riskPenalties.some((p) => p.points >= 15);
  const recommendedAction = getRecommendedAction(totalScore, hasCriticalRisk);

  const assumptions = [
    ...locationResult.assumptions,
    ...eligibilityResult.assumptions,
    ...businessResult.assumptions,
  ];

  const missingData = [
    ...locationResult.missingData,
    ...eligibilityResult.missingData,
    ...(urgencyResult.missing ? ["No deadline specified"] : []),
    ...(urgencyResult.expired ? ["Deadline has passed"] : []),
  ];

  const whyHigh: string[] = [];
  const whyLow: string[] = [];

  if (valueScore >= 8) whyHigh.push(`High value potential ($${opportunity.estimatedValue.toLocaleString()})`);
  else if (valueScore <= 3) whyLow.push("Low estimated value");

  if (easeScore >= 8) whyHigh.push(`Easy to act: ${easeResult.description}`);
  else if (easeScore <= 3) whyLow.push(`High effort: ${easeResult.description}`);

  if (legitimacyScore >= 8) whyHigh.push("Trustworthy official source");
  else if (legitimacyScore <= 4) whyLow.push("Source trustworthiness is questionable");

  if (matchScore >= 8) whyHigh.push("Strong eligibility match for your profile");
  else if (matchScore <= 3) whyLow.push("Weak eligibility match");

  if (locationScore >= 8) whyHigh.push("Location compatible with your area");
  else if (locationScore <= 3) whyLow.push("Location mismatch");

  if (urgencyResult.expired) whyLow.push("Deal has expired");
  else if (urgencyScore >= 8) whyHigh.push("Deadline approaching — act soon");

  const riskWarnings = riskPenalties.map((p) => p.reason);
  const mainReasons = whyHigh.slice(0, 4);

  const improvements: string[] = [];
  if (!opportunity.sourceUrl) improvements.push("Add an official source URL");
  if (!opportunity.deadline) improvements.push("Confirm deadline");
  if (!opportunity.eligibility) improvements.push("Clarify eligibility requirements");
  if (locationScore < 5) improvements.push("Verify you qualify for this location");
  if (!profile) improvements.push("Complete your profile for better matching");
  if (opportunity.paperworkBurden >= 7) improvements.push("Prepare documents in advance to reduce effort");

  const explanation = buildExplanation(totalScore, band.label, recommendedAction, mainReasons, whyLow, riskWarnings);

  const audit = {
    mainReasons,
    riskWarnings,
    whyHigh,
    whyLow,
    improvements,
    easeDescription: easeResult.description,
    riskPenalties,
  };

  return {
    totalScore,
    scoreBand: band.label,
    valueScore,
    easeScore,
    legitimacyScore,
    urgencyScore,
    matchScore,
    locationScore,
    businessRelevanceScore,
    competitionScore,
    paperworkScore,
    burdenScore,
    upfrontScore,
    scamScore,
    repeatScore,
    riskPenaltyTotal,
    explanation,
    mainReasons,
    riskWarnings,
    whyHigh,
    whyLow,
    improvements,
    recommendedAction,
    easeDescription: easeResult.description,
    assumptions,
    missingData,
    audit,
  };
}

function buildExplanation(
  total: number,
  band: string,
  action: string,
  mainReasons: string[],
  whyLow: string[],
  riskWarnings: string[]
): string {
  const actionText =
    action === "act_now" ? "Act now if eligible."
    : action === "save" ? "Save and review when you have time."
    : "Likely not worth pursuing.";

  const parts = [`${band} (${total}/100). ${actionText}`];
  if (mainReasons.length > 0) parts.push(mainReasons[0]);
  if (whyLow.length > 0) parts.push(`Concern: ${whyLow[0]}`);
  if (riskWarnings.length > 0) parts.push(`Risk: ${riskWarnings[0]}`);
  return parts.join(" ");
}

// Legacy effort check for profile max
export function effortExceedsProfile(oppEffort: EffortLevel, maxEffort: EffortLevel): boolean {
  return EFFORT_ORDER[oppEffort] > EFFORT_ORDER[maxEffort];
}
