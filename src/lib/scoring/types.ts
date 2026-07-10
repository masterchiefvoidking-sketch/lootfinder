import type { EffortLevel, OpportunityCategory } from "@/generated/prisma/client";

export interface ScoringInput {
  title?: string;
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
  sourceUrl?: string | null;
  requiresUpfrontFee?: boolean;
  hasVagueTerms?: boolean;
  requiresSensitiveInfo?: boolean;
  hasHiddenSubscription?: boolean;
  hasLongContract?: boolean;
  requiresPersonalGuarantee?: boolean;
  predatoryApr?: boolean;
  fakeGrantLanguage?: boolean;
  requiresHardCreditPull?: boolean;
  isDuplicate?: boolean;
}

export interface ProfileMatchInput {
  location: string;
  businessType?: string;
  industry?: string;
  maxEffortLevel: EffortLevel;
  grantEligibilityTags: string[];
  equipmentNeeds: string[];
  vehicleNeeds: string[];
  constructionInterests: string[];
  creditComfort: string;
  willingnessForms: EffortLevel;
}

export type RecommendedAction = "act_now" | "save" | "ignore";

export interface ScoreAudit {
  mainReasons: string[];
  riskWarnings: string[];
  whyHigh: string[];
  whyLow: string[];
  improvements: string[];
  easeDescription: string;
  riskPenalties: { reason: string; points: number }[];
}

export interface ScoreBreakdown {
  totalScore: number;
  scoreBand: string;
  valueScore: number;
  easeScore: number;
  legitimacyScore: number;
  urgencyScore: number;
  matchScore: number;
  locationScore: number;
  businessRelevanceScore: number;
  competitionScore: number;
  paperworkScore: number;
  burdenScore: number;
  upfrontScore: number;
  scamScore: number;
  repeatScore: number;
  riskPenaltyTotal: number;
  explanation: string;
  mainReasons: string[];
  riskWarnings: string[];
  whyHigh: string[];
  whyLow: string[];
  improvements: string[];
  recommendedAction: RecommendedAction;
  easeDescription: string;
  assumptions: string[];
  missingData: string[];
  audit: ScoreAudit;
}
