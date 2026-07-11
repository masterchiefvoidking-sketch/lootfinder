import type { OpportunityCategory, EffortLevel } from "@/generated/prisma/client";
import type { ProfileForMatching, ProfileMatchResult } from "@/lib/matching";

export type RecommendationAction =
  | "APPLY_NOW"
  | "RESEARCH_FURTHER"
  | "WAIT"
  | "MONITOR"
  | "COMPARE_ALTERNATIVES"
  | "SKIP";

export const RECOMMENDATION_LABELS: Record<RecommendationAction, string> = {
  APPLY_NOW: "Apply Now",
  RESEARCH_FURTHER: "Research Further",
  WAIT: "Wait",
  MONITOR: "Monitor",
  COMPARE_ALTERNATIVES: "Compare Alternatives",
  SKIP: "Skip",
};

export type ConfidenceLevel = "high" | "medium" | "low";

export interface AnalystInput {
  id: string;
  title: string;
  category: OpportunityCategory;
  summary: string;
  estimatedValue: number;
  effortLevel: EffortLevel;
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
  lootScore: number;
  scoreBand: string;
  riskFlags: { type: string; severity: string; explanation: string }[];
  source?: {
    name: string;
    isVerified: boolean;
    trustLevel: string;
    type: string;
  } | null;
  attachments?: { filename: string; type: string; linkUrl: string | null }[];
}

export interface ConfidenceFactor {
  factor: string;
  score: number;
  maxScore: number;
  note: string;
}

export interface ExecutiveSummary {
  opportunityType: string;
  estimatedValue: number;
  estimatedTimeMinutes: number;
  /** @deprecated Use analysisCompleteness — not verification confidence */
  confidenceLevel: ConfidenceLevel;
  /** @deprecated Use analysisCompleteness — measures data completeness, not VEE verification */
  confidenceScore: number;
  /** How complete the analyst's input data is (0–100). Not verification confidence. */
  analysisCompleteness: number;
  /** Canonical VEE verification confidence when available */
  verificationConfidence?: number | null;
  overallRecommendation: RecommendationAction;
  recommendationLabel: string;
  recommendationReasoning: string;
  nextBestAction: string;
  worthYourTime: boolean;
}

export interface Explainability {
  positiveSignals: string[];
  negativeSignals: string[];
  unknownInformation: string[];
  eligibilityAssumptions: string[];
  riskFactors: string[];
  confidenceFactors: ConfidenceFactor[];
}

export interface EligibilityAnalysis {
  confirmed: string[];
  estimated: string[];
  unknown: string[];
}

export interface OpportunityBreakdown {
  whatIsThis: string;
  whyDoesItExist: string;
  whoIsItFor: string;
  whyRecommendedToYou: string;
  benefits: string[];
  drawbacks: string[];
  theCatch: string[];
  whatToVerify: string[];
  whatToDoNext: string[];
  purpose: string;
  requirements: string[];
  eligibility: EligibilityAnalysis;
  timeline: string;
  expectedPaperwork: string;
  estimatedEffort: string;
  financialValue: string;
  longTermValue: string;
  recurringValue: string;
  hiddenObligations: string[];
  potentialDownsides: string[];
}

export interface GrantAnalysis {
  eligibility: string;
  requiredDocuments: string[];
  applicationComplexity: string;
  typicalTimeline: string;
  fundingPurpose: string;
  restrictions: string[];
  reportingRequirements: string[];
  renewability: string;
  profileQualification: { likelihood: string; basis: string; isEstimate: boolean };
}

export interface LoanAnalysis {
  loanType: string;
  estimatedBorrowingCost: string;
  fees: string[];
  repaymentStructure: string;
  collateralRequirements: string;
  creditConsiderations: string[];
  businessRequirements: string[];
  advantages: string[];
  disadvantages: string[];
  missingInformation: string[];
}

export interface DealAnalysis {
  retailValue: string;
  currentPrice: string;
  estimatedSavings: string;
  comparablePricing: string;
  timeSensitivity: string;
  inventoryRisk: string;
  warrantyInfo: string;
  returnPolicy: string;
  shippingConsiderations: string;
  bundleOpportunities: string;
}

export interface RebateAnalysis {
  requirements: string[];
  purchaseDeadline: string;
  submissionDeadline: string;
  requiredDocumentation: string[];
  processingTime: string;
  expectedPayout: string;
  commonFailureReasons: string[];
}

export interface AuctionAnalysis {
  currentBid: string;
  estimatedMarketValue: string;
  auctionEndTime: string;
  buyerPremiums: string;
  taxes: string;
  shipping: string;
  inspectionAvailability: string;
  knownRisks: string[];
  estimatedTotalAcquisitionCost: string;
}

export interface ContractAnalysis {
  lengthOfCommitment: string;
  automaticRenewal: string;
  cancellationTerms: string;
  personalGuarantee: string;
  collateralRequirements: string;
  interestRates: string;
  fees: string[];
  reportingObligations: string[];
  penalties: string[];
  missingInformation: string[];
  disclaimer: string;
}

export interface CategoryAnalysis {
  analyzerType: "grant" | "loan" | "deal" | "auction" | "rebate" | "contract" | "general";
  grant?: GrantAnalysis;
  loan?: LoanAnalysis;
  deal?: DealAnalysis;
  rebate?: RebateAnalysis;
  auction?: AuctionAnalysis;
  contract?: ContractAnalysis;
}

export interface AnalystResult {
  version: string;
  generatedAt: string;
  opportunityId: string;
  executiveSummary: ExecutiveSummary;
  explainability: Explainability;
  breakdown: OpportunityBreakdown;
  categoryAnalysis: CategoryAnalysis;
  personalizationNotes: string[];
  safetyDisclaimers: string[];
  profileMatch?: ProfileMatchResult;
}

export interface ComparisonDimension {
  dimension: string;
  values: Record<string, string>;
  winner?: string;
}

export interface ComparisonTradeoff {
  opportunityId: string;
  title: string;
  strengths: string[];
  weaknesses: string[];
}

export interface ComparisonResult {
  opportunityIds: string[];
  dimensions: ComparisonDimension[];
  tradeoffs: ComparisonTradeoff[];
  summary: string;
  recommendation: string;
}

export interface AnalystContext {
  profile?: ProfileForMatching;
  profileMatch?: ProfileMatchResult;
  /** Canonical VEE verification confidence (0–100) */
  verificationConfidence?: number | null;
}
