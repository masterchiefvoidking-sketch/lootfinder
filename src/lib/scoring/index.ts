import type { EffortLevel, OpportunityCategory } from "@/generated/prisma/client";

export interface ScoringInput {
  estimatedValue: number;
  effortLevel: EffortLevel;
  isOfficialSource: boolean;
  hasVerifiedOrg: boolean;
  deadline: Date | null;
  competitionLevel: number;
  paperworkBurden: number;
  contractBurden: number;
  upfrontCost: number;
  scamRisk: number;
  repeatability: number;
  category: OpportunityCategory;
  locationLimits: string;
  eligibility: string;
  summary: string;
}

export interface ProfileMatchInput {
  location: string;
  maxEffortLevel: EffortLevel;
  grantEligibilityTags: string[];
  equipmentNeeds: string[];
  vehicleNeeds: string[];
  constructionInterests: string[];
  creditComfort: string;
  willingnessForms: EffortLevel;
}

export interface ScoreBreakdown {
  totalScore: number;
  valueScore: number;
  easeScore: number;
  legitimacyScore: number;
  urgencyScore: number;
  matchScore: number;
  competitionScore: number;
  paperworkScore: number;
  burdenScore: number;
  upfrontScore: number;
  scamScore: number;
  repeatScore: number;
  explanation: string;
  assumptions: string[];
  missingData: string[];
}

const EFFORT_WEIGHTS: Record<EffortLevel, number> = {
  MINIMAL: 10,
  LOW: 8,
  MEDIUM: 5,
  HIGH: 3,
  EXTREME: 1,
};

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
  if (estimatedValue < 100) return 3;
  if (estimatedValue < 500) return 5;
  if (estimatedValue < 2000) return 7;
  if (estimatedValue < 10000) return 9;
  return 10;
}

function scoreEase(effortLevel: EffortLevel): number {
  return EFFORT_WEIGHTS[effortLevel];
}

function scoreLegitimacy(isOfficialSource: boolean, hasVerifiedOrg: boolean): number {
  let score = 5;
  if (isOfficialSource) score += 3;
  if (hasVerifiedOrg) score += 2;
  return clamp(score);
}

function scoreUrgency(deadline: Date | null): number {
  if (!deadline) return 4;
  const now = new Date();
  const days = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (days < 0) return 0;
  if (days <= 3) return 10;
  if (days <= 7) return 9;
  if (days <= 14) return 7;
  if (days <= 30) return 5;
  if (days <= 90) return 3;
  return 2;
}

function scoreCompetition(competitionLevel: number): number {
  return clamp(11 - competitionLevel);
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

function scoreProfileMatch(
  opportunity: ScoringInput,
  profile?: ProfileMatchInput
): { score: number; assumptions: string[]; missingData: string[] } {
  const assumptions: string[] = [];
  const missingData: string[] = [];

  if (!profile) {
    missingData.push("No user profile — eligibility match uses neutral baseline");
    return { score: 5, assumptions, missingData };
  }

  let score = 5;

  if (opportunity.locationLimits) {
    const loc = opportunity.locationLimits.toLowerCase();
    const userLoc = profile.location.toLowerCase();
    if (userLoc && (loc.includes("nationwide") || loc.includes("all states") || loc.includes(userLoc))) {
      score += 2;
      assumptions.push("Location appears compatible with your profile");
    } else if (userLoc && !loc.includes(userLoc)) {
      score -= 2;
      assumptions.push("Location may not match your area");
    }
  } else {
    missingData.push("No location limits specified");
  }

  const maxEffort = EFFORT_ORDER[profile.maxEffortLevel];
  const oppEffort = EFFORT_ORDER[opportunity.effortLevel];
  if (oppEffort <= maxEffort) {
    score += 2;
    assumptions.push("Effort level fits your maximum willingness");
  } else {
    score -= 3;
    assumptions.push("Effort exceeds your preferred maximum");
  }

  const eligibilityLower = opportunity.eligibility.toLowerCase();
  const tags = profile.grantEligibilityTags.map((t) => t.toLowerCase());
  const matchedTags = tags.filter((t) => eligibilityLower.includes(t));
  if (matchedTags.length > 0) {
    score += Math.min(3, matchedTags.length);
    assumptions.push(`Eligibility tags match: ${matchedTags.join(", ")}`);
  }

  if (opportunity.category === "TOOLS_EQUIPMENT" || opportunity.category === "CONTRACTOR_SUPPLIES") {
    const needs = [...profile.equipmentNeeds, ...profile.constructionInterests];
    if (needs.some((n) => opportunity.summary.toLowerCase().includes(n.toLowerCase()))) {
      score += 2;
      assumptions.push("Matches your equipment/construction interests");
    }
  }

  if (opportunity.category === "VEHICLES_TRAILERS") {
    if (profile.vehicleNeeds.some((n) => opportunity.summary.toLowerCase().includes(n.toLowerCase()))) {
      score += 2;
      assumptions.push("Matches your vehicle needs");
    }
  }

  return { score: clamp(score), assumptions, missingData };
}

export function calculateLootScore(
  opportunity: ScoringInput,
  profile?: ProfileMatchInput
): ScoreBreakdown {
  const valueScore = scoreValue(opportunity.estimatedValue);
  const easeScore = scoreEase(opportunity.effortLevel);
  const legitimacyScore = scoreLegitimacy(opportunity.isOfficialSource, opportunity.hasVerifiedOrg);
  const urgencyScore = scoreUrgency(opportunity.deadline);
  const competitionScore = scoreCompetition(opportunity.competitionLevel);
  const paperworkScore = scorePaperwork(opportunity.paperworkBurden);
  const burdenScore = scoreBurden(opportunity.contractBurden);
  const upfrontScore = scoreUpfront(opportunity.upfrontCost, opportunity.estimatedValue);
  const scamScore = scoreScam(opportunity.scamRisk);
  const repeatScore = scoreRepeat(opportunity.repeatability);

  const matchResult = scoreProfileMatch(opportunity, profile);
  const matchScore = matchResult.score;

  const weights = {
    value: 1.5,
    ease: 1.3,
    legitimacy: 1.4,
    urgency: 0.8,
    match: 1.2,
    competition: 0.7,
    paperwork: 0.6,
    burden: 0.6,
    upfront: 1.0,
    scam: 1.3,
    repeat: 0.5,
  };

  const weightedSum =
    valueScore * weights.value +
    easeScore * weights.ease +
    legitimacyScore * weights.legitimacy +
    urgencyScore * weights.urgency +
    matchScore * weights.match +
    competitionScore * weights.competition +
    paperworkScore * weights.paperwork +
    burdenScore * weights.burden +
    upfrontScore * weights.upfront +
    scamScore * weights.scam +
    repeatScore * weights.repeat;

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
  const totalScore = Math.round((weightedSum / totalWeight) * 10);

  const explanation = buildExplanation(totalScore, {
    valueScore,
    easeScore,
    legitimacyScore,
    urgencyScore,
    matchScore,
    scamScore,
    upfrontScore,
  });

  return {
    totalScore: clamp(totalScore, 0, 100),
    valueScore,
    easeScore,
    legitimacyScore,
    urgencyScore,
    matchScore,
    competitionScore,
    paperworkScore,
    burdenScore,
    upfrontScore,
    scamScore,
    repeatScore,
    explanation,
    assumptions: matchResult.assumptions,
    missingData: matchResult.missingData,
  };
}

function buildExplanation(
  total: number,
  scores: {
    valueScore: number;
    easeScore: number;
    legitimacyScore: number;
    urgencyScore: number;
    matchScore: number;
    scamScore: number;
    upfrontScore: number;
  }
): string {
  const parts: string[] = [];

  if (total >= 75) parts.push("Strong opportunity worth pursuing.");
  else if (total >= 55) parts.push("Decent opportunity — review details before acting.");
  else if (total >= 35) parts.push("Marginal — only pursue if highly relevant to you.");
  else parts.push("Low priority — likely not worth your time.");

  if (scores.valueScore >= 8) parts.push("High estimated value.");
  if (scores.easeScore >= 8) parts.push("Low effort required.");
  if (scores.legitimacyScore >= 8) parts.push("Legitimate official source.");
  if (scores.urgencyScore >= 8) parts.push("Deadline is approaching soon.");
  if (scores.matchScore >= 8) parts.push("Good fit for your profile.");
  if (scores.scamScore <= 4) parts.push("Elevated scam risk — proceed with caution.");
  if (scores.upfrontScore <= 4) parts.push("Significant upfront cost relative to value.");

  return parts.join(" ");
}

export function getScoreColor(score: number): string {
  if (score >= 75) return "text-emerald-400";
  if (score >= 55) return "text-amber-400";
  if (score >= 35) return "text-orange-400";
  return "text-red-400";
}

export function getScoreLabel(score: number): string {
  if (score >= 75) return "Hot Loot";
  if (score >= 55) return "Worth a Look";
  if (score >= 35) return "Maybe";
  return "Skip It";
}
