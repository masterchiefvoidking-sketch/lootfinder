import type { EffortLevel, OpportunityCategory } from "@/generated/prisma/client";
import type {
  ProfileForMatching,
  OpportunityForMatching,
  ProfileMatchResult,
  DimensionScore,
} from "./types";
import { getMatchLabel } from "./labels";

const EFFORT_ORDER: Record<EffortLevel, number> = {
  MINIMAL: 1,
  LOW: 2,
  MEDIUM: 3,
  HIGH: 4,
  EXTREME: 5,
};

const CATEGORY_NEED_MAP: Partial<Record<OpportunityCategory, keyof ProfileForMatching>> = {
  TOOLS_EQUIPMENT: "equipmentNeeds",
  CONTRACTOR_SUPPLIES: "equipmentNeeds",
  VEHICLES_TRAILERS: "vehicleNeeds",
  AUCTIONS: "vehicleNeeds",
  HOUSING_PROPERTY: "propertyGoals",
  REBATES: "homeImprovementNeeds",
  TAX_CREDITS: "homeImprovementNeeds",
  LOCAL_PROGRAMS: "propertyGoals",
};

const LOAN_CATEGORIES: OpportunityCategory[] = ["LOANS", "BUSINESS_FUNDING"];

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function tokenize(text: string): string[] {
  return normalize(text).split(" ").filter((t) => t.length > 2);
}

function overlapScore(terms: string[], text: string): number {
  if (terms.length === 0) return 5;
  const tokens = tokenize(text);
  const hits = terms.filter((t) => {
    const nt = normalize(t);
    return tokens.some((tok) => tok.includes(nt) || nt.includes(tok));
  });
  if (hits.length === 0) return 2;
  return Math.min(10, 4 + Math.round((hits.length / terms.length) * 6));
}

function isNationwide(locationLimits: string): boolean {
  const l = normalize(locationLimits);
  return (
    l.includes("nationwide") ||
    l.includes("united states") ||
    l.includes("us ") ||
    l === "us" ||
    l.includes("all states") ||
    l.includes("online") ||
    l.includes("ships nationwide")
  );
}

function scoreLocation(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  if (!profile.location.trim()) {
    return { dimension: "Location", score: 5, maxScore, note: "No profile location set" };
  }
  if (!opp.locationLimits.trim() || isNationwide(opp.locationLimits)) {
    return { dimension: "Location", score: 8, maxScore, note: "Available nationwide or online" };
  }
  const profileLoc = normalize(profile.location);
  const oppLoc = normalize(opp.locationLimits);
  if (oppLoc.includes(profileLoc) || profileLoc.includes(oppLoc.split(",")[0] ?? "")) {
    return { dimension: "Location", score: 10, maxScore, note: `Matches your location (${profile.location})` };
  }
  const profileTokens = tokenize(profile.location);
  const hits = profileTokens.filter((t) => oppLoc.includes(t));
  if (hits.length > 0) {
    return {
      dimension: "Location",
      score: 7,
      maxScore,
      note: `Partial location overlap (${hits.join(", ")})`,
    };
  }
  if (profile.localRadiusMiles > 0 && oppLoc.includes("local")) {
    return { dimension: "Location", score: 4, maxScore, note: "Local-only opportunity outside your area" };
  }
  return { dimension: "Location", score: 2, maxScore, note: "Location does not match your area" };
}

function scoreIndustry(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  const text = `${opp.title} ${opp.summary} ${opp.eligibility}`;
  const industryTerms = [profile.industry, profile.businessType, ...profile.businessInterests].filter(Boolean);
  if (industryTerms.length === 0) {
    return { dimension: "Industry", score: 5, maxScore, note: "No industry info in profile" };
  }
  const score = overlapScore(industryTerms, text);
  const note =
    score >= 8
      ? `Strong industry fit for ${profile.industry || profile.businessType}`
      : score >= 5
        ? "Some industry relevance"
        : "Limited industry relevance";
  return { dimension: "Industry", score, maxScore, note };
}

function scoreBusinessStage(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  const text = normalize(`${opp.title} ${opp.summary} ${opp.eligibility}`);
  const stage = profile.businessStage;

  const stageKeywords: Record<string, string[]> = {
    IDEA: ["startup", "new business", "idea", "launch"],
    STARTUP: ["startup", "new business", "small business", "sole proprietor"],
    GROWING: ["growing", "expansion", "scale", "small business"],
    ESTABLISHED: ["established", "existing business", "commercial"],
    SOLO: ["sole proprietor", "freelance", "self-employed", "solo"],
  };

  const keywords = stageKeywords[stage] ?? [];
  if (keywords.length === 0) {
    return { dimension: "Business Stage", score: 5, maxScore, note: "Neutral business stage fit" };
  }

  const matches = keywords.filter((k) => text.includes(k));
  if (matches.length >= 2) {
    return { dimension: "Business Stage", score: 10, maxScore, note: `Fits ${stage.toLowerCase()} stage` };
  }
  if (matches.length === 1) {
    return { dimension: "Business Stage", score: 7, maxScore, note: `Partial fit for ${stage.toLowerCase()} stage` };
  }

  if (stage === "IDEA" && LOAN_CATEGORIES.includes(opp.category)) {
    return { dimension: "Business Stage", score: 6, maxScore, note: "Funding may help early-stage ideas" };
  }

  return { dimension: "Business Stage", score: 4, maxScore, note: "Unclear business stage alignment" };
}

function scoreEligibility(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  const text = `${opp.eligibility} ${opp.summary} ${opp.title}`;
  if (!opp.eligibility.trim() && profile.grantEligibilityTags.length === 0) {
    return { dimension: "Eligibility", score: 5, maxScore, note: "No eligibility criteria specified" };
  }
  if (profile.grantEligibilityTags.length === 0) {
    return { dimension: "Eligibility", score: 5, maxScore, note: "Add grant eligibility tags to improve matching" };
  }
  const score = overlapScore(profile.grantEligibilityTags, text);
  const note =
    score >= 8
      ? "You likely meet eligibility criteria"
      : score >= 5
        ? "Possible eligibility — verify requirements"
        : "Eligibility may not match your tags";
  return { dimension: "Eligibility", score, maxScore, note };
}

function scoreNeed(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  const text = `${opp.title} ${opp.summary}`;
  const needField = CATEGORY_NEED_MAP[opp.category];
  let needTerms: string[] = [];

  if (needField === "equipmentNeeds") needTerms = profile.equipmentNeeds;
  else if (needField === "vehicleNeeds") needTerms = profile.vehicleNeeds;
  else if (needField === "homeImprovementNeeds") needTerms = profile.homeImprovementNeeds;
  else if (needField === "propertyGoals") {
    needTerms = [profile.propertyGoals, profile.homePropertyGoals].filter(Boolean);
  }

  if (opp.category === "AUCTIONS" && profile.vehicleNeeds.length > 0) {
    needTerms = [...needTerms, ...profile.vehicleNeeds];
  }

  const interestTerms = [
    ...profile.personalInterests,
    ...profile.constructionInterests,
    ...needTerms,
  ].filter(Boolean);

  if (interestTerms.length === 0) {
    return { dimension: "Need", score: 5, maxScore, note: "No specific needs listed in profile" };
  }

  const score = overlapScore(interestTerms, text);
  const note =
    score >= 8
      ? "Directly addresses something you need"
      : score >= 5
        ? "Related to your interests or needs"
        : "Does not clearly address your stated needs";
  return { dimension: "Need", score, maxScore, note };
}

function scoreEffort(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  const oppEffort = EFFORT_ORDER[opp.effortLevel];
  const maxEffort = EFFORT_ORDER[profile.maxEffortLevel];
  const preferred = EFFORT_ORDER[profile.preferredEffortLevel];

  if (oppEffort <= maxEffort) {
    const closeness = Math.abs(oppEffort - preferred);
    const score = closeness === 0 ? 10 : closeness === 1 ? 8 : 6;
    return {
      dimension: "Effort",
      score,
      maxScore,
      note: `Effort level (${opp.effortLevel.toLowerCase()}) is within your tolerance`,
    };
  }

  const gap = oppEffort - maxEffort;
  const score = Math.max(1, 4 - gap);
  return {
    dimension: "Effort",
    score,
    maxScore,
    note: `Requires more effort (${opp.effortLevel.toLowerCase()}) than your max (${profile.maxEffortLevel.toLowerCase()})`,
  };
}

function scoreCategory(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  if (profile.excludedCategories.includes(opp.category)) {
    return { dimension: "Category", score: 0, maxScore, note: "Category is in your excluded list" };
  }
  if (profile.preferredCategories.length === 0) {
    return { dimension: "Category", score: 6, maxScore, note: "No preferred categories set — neutral fit" };
  }
  if (profile.preferredCategories.includes(opp.category)) {
    return { dimension: "Category", score: 10, maxScore, note: "Matches a preferred category" };
  }
  return { dimension: "Category", score: 3, maxScore, note: "Not in your preferred categories" };
}

function scoreRiskTolerance(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  const comfort = profile.creditComfort;

  if (LOAN_CATEGORIES.includes(opp.category)) {
    if (comfort === "AVOID_DEBT") {
      return { dimension: "Risk Tolerance", score: 1, maxScore, note: "Loan opportunity — you prefer to avoid debt" };
    }
    if (comfort === "LOW") {
      return { dimension: "Risk Tolerance", score: 4, maxScore, note: "Loan opportunity — low debt comfort" };
    }
    if (comfort === "MODERATE") {
      return { dimension: "Risk Tolerance", score: 7, maxScore, note: "Loan fits moderate debt comfort" };
    }
    return { dimension: "Risk Tolerance", score: 9, maxScore, note: "Loan fits your debt comfort level" };
  }

  if (opp.scamRisk >= 7 || opp.riskLevel === "CRITICAL" || opp.riskLevel === "HIGH") {
    if (comfort === "AVOID_DEBT" || comfort === "LOW") {
      return { dimension: "Risk Tolerance", score: 2, maxScore, note: "High-risk opportunity — below your comfort" };
    }
    return { dimension: "Risk Tolerance", score: 4, maxScore, note: "Elevated risk detected" };
  }

  if (opp.upfrontCost > 500) {
    if (comfort === "AVOID_DEBT" || comfort === "LOW") {
      return { dimension: "Risk Tolerance", score: 3, maxScore, note: "Upfront cost may exceed risk tolerance" };
    }
  }

  return { dimension: "Risk Tolerance", score: 8, maxScore, note: "Risk level aligns with your comfort" };
}

function paperworkToEffort(burden: number): EffortLevel {
  if (burden <= 2) return "MINIMAL";
  if (burden <= 4) return "LOW";
  if (burden <= 6) return "MEDIUM";
  if (burden <= 8) return "HIGH";
  return "EXTREME";
}

function scoreContractTolerance(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  const paperworkEffort = EFFORT_ORDER[paperworkToEffort(opp.paperworkBurden)];
  const maxPaperwork = EFFORT_ORDER[profile.maxPaperworkTolerance];
  const maxContract = EFFORT_ORDER[profile.maxContractTolerance];
  const contractEffort = EFFORT_ORDER[paperworkToEffort(opp.contractBurden)];

  let score = 10;
  const issues: string[] = [];

  if (paperworkEffort > maxPaperwork) {
    score -= (paperworkEffort - maxPaperwork) * 2;
    issues.push("paperwork burden");
  }
  if (contractEffort > maxContract) {
    score -= (contractEffort - maxContract) * 2;
    issues.push("contract length");
  }

  score = Math.max(0, Math.min(10, score));
  const note =
    issues.length === 0
      ? "Paperwork and contract burden within tolerance"
      : `Exceeds tolerance for ${issues.join(" and ")}`;
  return { dimension: "Contract Tolerance", score, maxScore, note };
}

function scoreValueThreshold(profile: ProfileForMatching, opp: OpportunityForMatching): DimensionScore {
  const maxScore = 10;
  const min = profile.minimumEstimatedValue;
  if (min <= 0) {
    return { dimension: "Value Threshold", score: 7, maxScore, note: "No minimum value set" };
  }
  if (opp.estimatedValue >= min) {
    const ratio = opp.estimatedValue / min;
    const score = ratio >= 5 ? 10 : ratio >= 2 ? 8 : 6;
    return {
      dimension: "Value Threshold",
      score,
      maxScore,
      note: `Value ($${opp.estimatedValue.toLocaleString()}) meets your minimum ($${min.toLocaleString()})`,
    };
  }
  const ratio = opp.estimatedValue / min;
  const score = ratio >= 0.5 ? 4 : ratio >= 0.25 ? 2 : 0;
  return {
    dimension: "Value Threshold",
    score,
    maxScore,
    note: `Value ($${opp.estimatedValue.toLocaleString()}) below your minimum ($${min.toLocaleString()})`,
  };
}

function detectMissingInfo(profile: ProfileForMatching): string[] {
  const missing: string[] = [];
  if (!profile.location.trim()) missing.push("Location");
  if (!profile.industry.trim() && !profile.businessType.trim()) missing.push("Industry or business type");
  if (profile.grantEligibilityTags.length === 0) missing.push("Grant eligibility tags");
  if (profile.preferredCategories.length === 0) missing.push("Preferred opportunity categories");
  if (profile.personalInterests.length === 0 && profile.businessInterests.length === 0) {
    missing.push("Personal or business interests");
  }
  if (profile.minimumEstimatedValue <= 0) missing.push("Minimum estimated value");
  return missing;
}

function suggestUpdates(
  profile: ProfileForMatching,
  opp: OpportunityForMatching,
  dimensions: DimensionScore[]
): string[] {
  const suggestions: string[] = [];
  const missing = detectMissingInfo(profile);
  if (missing.length > 0) {
    suggestions.push(`Complete profile fields: ${missing.join(", ")}`);
  }

  const lowDims = dimensions.filter((d) => d.score < 5);
  for (const dim of lowDims) {
    if (dim.dimension === "Location" && profile.location) {
      suggestions.push("Expand local radius or add nearby cities if you're open to regional opportunities");
    }
    if (dim.dimension === "Category" && profile.preferredCategories.length > 0) {
      suggestions.push(`Consider adding ${opp.category.replace(/_/g, " ").toLowerCase()} to preferred categories if relevant`);
    }
    if (dim.dimension === "Eligibility") {
      suggestions.push("Review opportunity eligibility and add matching tags to your profile");
    }
    if (dim.dimension === "Need") {
      if (opp.category === "TOOLS_EQUIPMENT" || opp.category === "CONTRACTOR_SUPPLIES") {
        suggestions.push("Add equipment needs that match opportunities you want to see");
      }
      if (opp.category === "VEHICLES_TRAILERS" || opp.category === "AUCTIONS") {
        suggestions.push("Add vehicle needs to improve vehicle-related matches");
      }
    }
  }

  return [...new Set(suggestions)].slice(0, 5);
}

export function calculateProfileMatch(
  profile: ProfileForMatching,
  opportunity: OpportunityForMatching
): ProfileMatchResult {
  const dimensions: DimensionScore[] = [
    scoreLocation(profile, opportunity),
    scoreIndustry(profile, opportunity),
    scoreBusinessStage(profile, opportunity),
    scoreEligibility(profile, opportunity),
    scoreNeed(profile, opportunity),
    scoreEffort(profile, opportunity),
    scoreCategory(profile, opportunity),
    scoreRiskTolerance(profile, opportunity),
    scoreContractTolerance(profile, opportunity),
    scoreValueThreshold(profile, opportunity),
  ];

  const totalPossible = dimensions.reduce((sum, d) => sum + d.maxScore, 0);
  const totalScore = dimensions.reduce((sum, d) => sum + d.score, 0);
  const matchScore = Math.round((totalScore / totalPossible) * 100);

  const whyMatches = dimensions
    .filter((d) => d.score >= 7)
    .map((d) => d.note)
    .slice(0, 5);

  const whyNotMatches = dimensions
    .filter((d) => d.score <= 4)
    .map((d) => `${d.dimension}: ${d.note}`)
    .slice(0, 5);

  const missingProfileInfo = detectMissingInfo(profile);
  const suggestedUpdates = suggestUpdates(profile, opportunity, dimensions);

  return {
    matchScore,
    matchLabel: getMatchLabel(matchScore),
    whyMatches,
    whyNotMatches,
    missingProfileInfo,
    suggestedUpdates,
    dimensions,
  };
}

export function opportunityToMatchingInput(opp: {
  title: string;
  category: OpportunityCategory;
  summary: string;
  estimatedValue: number;
  effortLevel: EffortLevel;
  locationLimits: string;
  eligibility: string;
  paperworkBurden: number;
  contractBurden: number;
  scamRisk: number;
  riskLevel: string;
  upfrontCost: number;
}): OpportunityForMatching {
  return {
    title: opp.title,
    category: opp.category,
    summary: opp.summary,
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    locationLimits: opp.locationLimits,
    eligibility: opp.eligibility,
    paperworkBurden: opp.paperworkBurden,
    contractBurden: opp.contractBurden,
    scamRisk: opp.scamRisk,
    riskLevel: opp.riskLevel,
    upfrontCost: opp.upfrontCost,
  };
}
