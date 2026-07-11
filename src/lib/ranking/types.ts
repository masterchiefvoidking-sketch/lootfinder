import type { OpportunityCategory } from "@/generated/prisma/client";

export type RankingContext =
  | "DISCOVERY"
  | "SEARCH"
  | "DASHBOARD"
  | "COMMAND_CENTER"
  | "EXECUTIVE"
  | "RADAR"
  | "PROJECT"
  | "BUSINESS_WEALTH";

export type RankingBand =
  | "CRITICAL"
  | "TOP_PRIORITY"
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "SUPPRESSED";

export interface RankingFactorResult {
  raw: number | null;
  normalized: number;
  weight: number;
  contribution: number;
  label: string;
  explanation: string;
}

export interface RankingAdjustment {
  label: string;
  delta: number;
  explanation: string;
}

export interface UserRankingResult {
  opportunityId: string;
  rankScore: number;
  rankBand: RankingBand;
  context: RankingContext;
  version: string;
  suppressed: boolean;
  suppressionReason?: string;

  factors: {
    lootQuality: RankingFactorResult;
    profileMatch: RankingFactorResult;
    verificationConfidence: RankingFactorResult;
    urgency: RankingFactorResult;
    projectRelevance: RankingFactorResult;
    sourceTrust: RankingFactorResult;
    userPreference: RankingFactorResult;
    freshness: RankingFactorResult;
    businessWealth?: RankingFactorResult;
    queryRelevance?: RankingFactorResult;
  };

  boosts: RankingAdjustment[];
  penalties: RankingAdjustment[];

  reasons: string[];
  warnings: string[];
  missingInputs: string[];

  calculatedAt: Date;
}

export interface RankableOpportunityInput {
  id: string;
  title: string;
  category: OpportunityCategory | string;
  estimatedValue: number;
  effortLevel: string;
  estimatedTimeMinutes?: number;
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;

  lootScore: number;
  matchScore: number;
  matchLabel?: string;
  confirmedIneligible?: boolean;

  sourceTrustLevel?: string | null;
  confidenceScore?: number | null;
  conflictCount?: number;
  verificationFreshness?: number | null;

  projectRelevance?: number;
  userPreferenceScore?: number;
  queryRelevance?: number;

  businessWealthScore?: number;
  businessWealthExplanation?: string;

  pipelineStatus?: string | null;
  scamRisk?: number;
  riskLevel?: string;
  isArchived?: boolean;
  isExcludedCategory?: boolean;
  isExcludedSource?: boolean;
  isSyntheticDemo?: boolean;

  radarChangeSeverity?: string | null;
}

export interface RankForUserOptions {
  context: RankingContext;
  query?: string;
  includeSuppressed?: boolean;
  now?: Date;
}

export interface RankForUserInput {
  userId: string;
  profileId?: string | null;
  opportunities: RankableOpportunityInput[];
  options: RankForUserOptions;
}

export interface OpportunityCandidateFilters {
  q?: string;
  categories?: OpportunityCategory[];
  minScore?: number;
  minValue?: number;
  maxValue?: number;
  legendaryOnly?: boolean;
  expiresThisWeek?: boolean;
  excludeArchived?: boolean;
  excludeExpired?: boolean;
  status?: string;
}

export interface GetRankedOpportunitiesInput {
  userId: string;
  profileId?: string | null;
  context: RankingContext;
  filters?: OpportunityCandidateFilters;
  cursor?: string;
  limit?: number;
  candidateLimit?: number;
  query?: string;
}

export interface GetRankedOpportunitiesResult {
  items: UserRankingResult[];
  nextCursor: string | null;
  totalCandidates: number;
}
