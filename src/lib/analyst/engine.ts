import type { OpportunityCategory } from "@/generated/prisma/client";
import type {
  AnalystInput,
  AnalystResult,
  AnalystContext,
  CategoryAnalysis,
  OpportunityBreakdown,
  Explainability,
} from "./types";
import { CATEGORY_LABELS } from "@/lib/constants";
import { EFFORT_TIME_MINUTES } from "@/lib/command-center/constants";
import { calculateConfidence } from "./confidence";
import { deriveRecommendation, isWorthYourTime } from "./recommendation";
import { SAFETY_DISCLAIMERS, ensureNoGuarantees } from "./safety";
import { analyzeGrant } from "./analyzers/grant";
import { analyzeLoan } from "./analyzers/loan";
import { analyzeDeal } from "./analyzers/deal";
import { analyzeRebate } from "./analyzers/rebate";
import { analyzeAuction } from "./analyzers/auction";
import { analyzeContract } from "./analyzers/contract";
import { RECOMMENDATION_LABELS } from "./types";

const CATEGORY_PURPOSE: Partial<Record<OpportunityCategory, string>> = {
  GRANTS: "Provide non-dilutive funding for qualifying applicants",
  LOANS: "Provide capital with repayment obligations",
  REBATES: "Incentivize qualifying purchases or upgrades",
  TAX_CREDITS: "Reduce tax liability for qualifying expenditures",
  AUCTIONS: "Sell surplus assets to highest bidder",
  DISCOUNTS: "Reduce purchase price for qualifying buyers",
  BUSINESS_FUNDING: "Support business growth or operations",
  LOCAL_PROGRAMS: "Address local economic or community needs",
};

function resolveAnalyzerType(category: OpportunityCategory): CategoryAnalysis["analyzerType"] {
  if (["GRANTS", "LOCAL_PROGRAMS"].includes(category)) return "grant";
  if (["LOANS", "BUSINESS_FUNDING"].includes(category)) return "loan";
  if (["REBATES", "TAX_CREDITS"].includes(category)) return "rebate";
  if (["AUCTIONS", "LIQUIDATION"].includes(category)) return "auction";
  if (["MARKETPLACE_DEALS", "DISCOUNTS", "FREEBIES", "CONTRACTOR_SUPPLIES", "TOOLS_EQUIPMENT"].includes(category))
    return "deal";
  return "general";
}

function buildCategoryAnalysis(input: AnalystInput, profile?: AnalystContext["profile"]): CategoryAnalysis {
  const type = resolveAnalyzerType(input.category);
  const contract = analyzeContract(input);

  const base: CategoryAnalysis = { analyzerType: type, contract };

  switch (type) {
    case "grant":
      return { ...base, grant: analyzeGrant(input, profile) };
    case "loan":
      return { ...base, loan: analyzeLoan(input) };
    case "deal":
      return { ...base, deal: analyzeDeal(input) };
    case "rebate":
      return { ...base, rebate: analyzeRebate(input) };
    case "auction":
      return { ...base, auction: analyzeAuction(input) };
    default:
      return base;
  }
}

function buildExplainability(
  input: AnalystInput,
  confidenceFactors: ReturnType<typeof calculateConfidence>["factors"],
  profileMatch?: AnalystContext["profileMatch"]
): Explainability {
  const positive: string[] = [];
  const negative: string[] = [];
  const unknown: string[] = [];
  const assumptions: string[] = [];
  const risks: string[] = input.riskFlags.map((f) => `${f.type}: ${f.explanation}`);

  if (input.isOfficialSource) positive.push("Listed as official source");
  if (input.hasVerifiedOrg) positive.push("Verified organization indicated");
  if (input.lootScore >= 75) positive.push(`Strong loot score: ${input.lootScore}/100`);
  if (profileMatch && profileMatch.matchScore >= 75) {
    positive.push(`Strong profile fit: ${profileMatch.matchLabel} (${profileMatch.matchScore}%)`);
    positive.push(...profileMatch.whyMatches.slice(0, 2));
  }
  if (input.estimatedValue >= 1000) positive.push(`Meaningful estimated value: $${input.estimatedValue.toLocaleString()}`);
  if (input.effortLevel === "MINIMAL" || input.effortLevel === "LOW") positive.push("Relatively low effort required");

  if (input.scamRisk >= 5) negative.push(`Elevated scam risk score: ${input.scamRisk}/10`);
  if (input.requiresUpfrontFee) negative.push("Requires upfront fee");
  if (input.hasVagueTerms) negative.push("Vague terms flagged");
  if (input.upfrontCost > 0) negative.push(`Upfront cost: $${input.upfrontCost}`);
  if (profileMatch) negative.push(...profileMatch.whyNotMatches.slice(0, 2));

  if (!input.eligibility.trim()) unknown.push("Full eligibility criteria");
  if (!input.sourceUrl) unknown.push("Official source URL");
  if (!input.deadline) unknown.push("Deadline or expiration date");
  if (!input.source) unknown.push("Source trust verification");

  if (profileMatch?.missingProfileInfo.length) {
    assumptions.push(`Profile incomplete: ${profileMatch.missingProfileInfo.join(", ")}`);
  }
  if (input.eligibility.trim()) {
    assumptions.push("Eligibility assessment assumes stated criteria are accurate and current");
  }

  return {
    positiveSignals: ensureNoGuarantees(positive),
    negativeSignals: ensureNoGuarantees(negative),
    unknownInformation: unknown,
    eligibilityAssumptions: assumptions,
    riskFactors: ensureNoGuarantees(risks),
    confidenceFactors,
  };
}

function buildBreakdown(
  input: AnalystInput,
  ctx: AnalystContext,
  recommendation: ReturnType<typeof deriveRecommendation>,
  worth: ReturnType<typeof isWorthYourTime>,
  categoryAnalysis: CategoryAnalysis
): OpportunityBreakdown {
  const timeMins = input.estimatedTimeMinutes || EFFORT_TIME_MINUTES[input.effortLevel] || 60;
  const grantElig = categoryAnalysis.grant?.profileQualification;

  const eligibility: OpportunityBreakdown["eligibility"] = {
    confirmed: input.eligibility.trim() ? [input.eligibility] : [],
    estimated: grantElig?.isEstimate ? [grantElig.basis] : [],
    unknown: input.eligibility.trim() ? [] : ["Full eligibility requirements not documented"],
  };

  const whyYou =
    ctx.profileMatch && ctx.profileMatch.whyMatches.length > 0
      ? ctx.profileMatch.whyMatches.join("; ")
      : ctx.profile
        ? "Shown based on your active profile preferences and opportunity category."
        : "No active profile — recommendation is based on opportunity data only.";

  const catches: string[] = [];
  if (input.requiresUpfrontFee) catches.push("Upfront payment required before receiving value");
  if (input.hasHiddenSubscription) catches.push("Possible hidden subscription or auto-renewal");
  if (input.hasLongContract) catches.push("Long-term contract commitment");
  if (input.upfrontCost > 0) catches.push(`Out-of-pocket cost: $${input.upfrontCost}`);
  if (catches.length === 0) catches.push("No obvious catch identified — still verify all terms");

  return {
    whatIsThis: `${CATEGORY_LABELS[input.category]} opportunity: ${input.title}`,
    whyDoesItExist: CATEGORY_PURPOSE[input.category] ?? "Purpose varies — verify with source",
    whoIsItFor: input.eligibility.trim() || "Target audience not fully specified — review official criteria",
    whyRecommendedToYou: whyYou,
    benefits: ensureNoGuarantees([
      `Potential value up to $${input.estimatedValue.toLocaleString()}`,
      input.repeatability >= 6 ? "May be repeatable benefit" : "",
      input.isOfficialSource ? "Official source indicators present" : "",
    ].filter(Boolean)),
    drawbacks: ensureNoGuarantees([
      `Estimated time: ${timeMins} minutes`,
      input.paperworkBurden >= 6 ? "Significant paperwork burden" : "",
      ...input.riskFlags.slice(0, 3).map((f) => f.explanation),
    ].filter(Boolean)),
    theCatch: ensureNoGuarantees(catches),
    whatToVerify: ensureNoGuarantees([
      "Confirm opportunity is still available",
      "Verify eligibility with official source",
      "Read full terms and conditions",
      ...(input.sourceUrl ? ["Validate source URL authenticity"] : ["Locate official source"]),
      "Confirm deadline and required documents",
    ]),
    whatToDoNext: ensureNoGuarantees([recommendation.nextAction]),
    purpose: input.summary.slice(0, 300),
    requirements: input.eligibility.trim()
      ? [input.eligibility]
      : ["Requirements not fully documented"],
    eligibility,
    timeline: input.deadline
      ? `Deadline: ${input.deadline.toLocaleDateString()}`
      : "No deadline on file — urgency unknown",
    expectedPaperwork:
      input.paperworkBurden >= 7 ? "Heavy" : input.paperworkBurden >= 4 ? "Moderate" : "Light",
    estimatedEffort: `${timeMins} min (${input.effortLevel.toLowerCase()})`,
    financialValue: `Up to $${input.estimatedValue.toLocaleString()} — not guaranteed`,
    longTermValue: input.repeatability >= 6 ? "Possible ongoing benefit — verify terms" : "Likely one-time benefit",
    recurringValue: input.repeatability >= 7 ? "Repeatability score suggests recurring potential" : "Not identified as recurring",
    hiddenObligations: ensureNoGuarantees([
      ...(input.hasLongContract ? ["Long contract obligation"] : []),
      ...(input.requiresPersonalGuarantee ? ["Personal guarantee"] : []),
      ...(input.hasHiddenSubscription ? ["Subscription/auto-renewal"] : []),
      ...(input.paperworkBurden >= 6 ? ["Ongoing reporting possible"] : []),
    ]),
    potentialDownsides: ensureNoGuarantees([
      "Success is not guaranteed",
      ...(input.riskFlags.map((f) => f.explanation)),
    ]),
  };
}

export function analyzeOpportunity(input: AnalystInput, ctx: AnalystContext = {}): AnalystResult {
  const { score: analysisCompleteness, level: confidenceLevel, factors } = calculateConfidence(input);
  const recommendation = deriveRecommendation(input, analysisCompleteness, confidenceLevel, ctx.profileMatch);
  const worth = isWorthYourTime(input, recommendation.action, ctx.profileMatch?.matchScore);
  const categoryAnalysis = buildCategoryAnalysis(input, ctx.profile);

  const personalizationNotes: string[] = [];
  if (ctx.profile) {
    if (ctx.profile.industry) personalizationNotes.push(`Industry context: ${ctx.profile.industry}`);
    if (ctx.profile.location) personalizationNotes.push(`Location preference: ${ctx.profile.location}`);
    if (ctx.profile.minimumEstimatedValue > 0) {
      personalizationNotes.push(
        input.estimatedValue >= ctx.profile.minimumEstimatedValue
          ? `Meets your minimum value threshold ($${ctx.profile.minimumEstimatedValue})`
          : `Below your minimum value threshold ($${ctx.profile.minimumEstimatedValue})`
      );
    }
    if (ctx.profile.excludedCategories?.includes(input.category)) {
      personalizationNotes.push("This category is in your excluded list");
    }
  }
  if (ctx.profileMatch) {
    personalizationNotes.push(`Profile match: ${ctx.profileMatch.matchLabel} (${ctx.profileMatch.matchScore}%)`);
  }

  return {
    version: "1.0.0",
    generatedAt: new Date().toISOString(),
    opportunityId: input.id,
    executiveSummary: {
      opportunityType: CATEGORY_LABELS[input.category] ?? input.category,
      estimatedValue: input.estimatedValue,
      estimatedTimeMinutes: input.estimatedTimeMinutes || EFFORT_TIME_MINUTES[input.effortLevel] || 60,
      confidenceLevel,
      confidenceScore: analysisCompleteness,
      analysisCompleteness,
      verificationConfidence: ctx.verificationConfidence ?? null,
      overallRecommendation: recommendation.action,
      recommendationLabel: RECOMMENDATION_LABELS[recommendation.action],
      recommendationReasoning: recommendation.reasoning,
      nextBestAction: recommendation.nextAction,
      worthYourTime: worth.worth,
    },
    explainability: buildExplainability(input, factors, ctx.profileMatch),
    breakdown: buildBreakdown(input, ctx, recommendation, worth, categoryAnalysis),
    categoryAnalysis,
    personalizationNotes,
    safetyDisclaimers: SAFETY_DISCLAIMERS,
    profileMatch: ctx.profileMatch,
  };
}

export function opportunityToAnalystInput(opp: {
  id: string;
  title: string;
  category: OpportunityCategory;
  summary: string;
  estimatedValue: number;
  effortLevel: AnalystInput["effortLevel"];
  estimatedTimeMinutes: number;
  deadline: Date | null;
  locationLimits: string;
  eligibility: string;
  sourceUrl: string | null;
  recommendedAction: string;
  paperworkBurden: number;
  contractBurden: number;
  upfrontCost: number;
  scamRisk: number;
  riskLevel: string;
  repeatability: number;
  isOfficialSource: boolean;
  hasVerifiedOrg: boolean;
  requiresUpfrontFee: boolean;
  hasVagueTerms: boolean;
  requiresSensitiveInfo: boolean;
  hasHiddenSubscription: boolean;
  hasLongContract: boolean;
  requiresPersonalGuarantee: boolean;
  predatoryApr: boolean;
  fakeGrantLanguage: boolean;
  createdAt: Date;
  score?: { totalScore: number; scoreBand: string } | null;
  riskFlags?: { type: string; severity: string; explanation: string }[];
  source?: AnalystInput["source"];
  attachments?: AnalystInput["attachments"];
}): AnalystInput {
  return {
    id: opp.id,
    title: opp.title,
    category: opp.category,
    summary: opp.summary,
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    estimatedTimeMinutes: opp.estimatedTimeMinutes,
    deadline: opp.deadline,
    locationLimits: opp.locationLimits,
    eligibility: opp.eligibility,
    sourceUrl: opp.sourceUrl,
    recommendedAction: opp.recommendedAction,
    paperworkBurden: opp.paperworkBurden,
    contractBurden: opp.contractBurden,
    upfrontCost: opp.upfrontCost,
    scamRisk: opp.scamRisk,
    riskLevel: opp.riskLevel,
    repeatability: opp.repeatability,
    isOfficialSource: opp.isOfficialSource,
    hasVerifiedOrg: opp.hasVerifiedOrg,
    requiresUpfrontFee: opp.requiresUpfrontFee,
    hasVagueTerms: opp.hasVagueTerms,
    requiresSensitiveInfo: opp.requiresSensitiveInfo,
    hasHiddenSubscription: opp.hasHiddenSubscription,
    hasLongContract: opp.hasLongContract,
    requiresPersonalGuarantee: opp.requiresPersonalGuarantee,
    predatoryApr: opp.predatoryApr,
    fakeGrantLanguage: opp.fakeGrantLanguage,
    createdAt: opp.createdAt,
    lootScore: opp.score?.totalScore ?? 0,
    scoreBand: opp.score?.scoreBand ?? "",
    riskFlags: opp.riskFlags ?? [],
    source: opp.source,
    attachments: opp.attachments,
  };
}
