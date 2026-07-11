import type { OpportunityCategory, RiskLevel, EffortLevel } from "@/generated/prisma/client";

export interface DiscoverySearchFilters {
  q?: string;
  categories?: OpportunityCategory[];
  country?: string;
  state?: string;
  county?: string;
  city?: string;
  maxDistanceMiles?: number;
  industry?: string;
  businessSize?: string;
  audience?: "personal" | "business" | "both";
  opportunityType?: string;
  minValue?: number;
  maxValue?: number;
  confirmedValueOnly?: boolean;
  deadlineBefore?: string;
  deadlineAfter?: string;
  maxApplicationMinutes?: number;
  difficulty?: EffortLevel;
  requiredDocuments?: string[];
  riskLevel?: RiskLevel;
  minTrustRating?: number;
  minApprovalLikelihood?: number;
  verifiedSourceOnly?: boolean;
  noContract?: boolean;
  renewable?: boolean;
  recurring?: boolean;
  oneTime?: boolean;
  localOnly?: boolean;
  nationalOnly?: boolean;
  recentlyAdded?: boolean;
  recentlyUpdated?: boolean;
  legendaryOnly?: boolean;
  minScore?: number;
  page?: number;
  pageSize?: number;
  sortBy?: "relevance" | "match" | "score" | "value" | "deadline" | "freshness" | "effort";
  sortDir?: "asc" | "desc";
}

export interface RankingFactor {
  name: string;
  score: number;
  weight: number;
  explanation: string;
}

export interface RankedResult {
  opportunityId: string;
  totalRankScore: number;
  factors: RankingFactor[];
  summary: string;
  rankBand?: string;
  version?: string;
}

export interface SemanticExpansion {
  originalQuery: string;
  expandedTerms: string[];
  matchedCategories: OpportunityCategory[];
  explanation: string;
}

export interface ParsedQuery {
  keywords: string[];
  phrases: string[];
  mustInclude: string[];
  mustExclude: string[];
  raw: string;
}

export interface CollectionDefinition {
  slug: string;
  name: string;
  description: string;
  icon: string;
  filter: Partial<DiscoverySearchFilters>;
}

export interface FeedSection {
  feedType: string;
  title: string;
  reason: string;
  opportunityIds: string[];
}

export interface SearchSuggestion {
  text: string;
  category?: OpportunityCategory;
  type: "recent" | "popular" | "category" | "semantic";
}

export interface ComparisonRow {
  dimension: string;
  values: Record<string, string | number>;
  winner?: string;
}

export interface DiscoveryAnalytics {
  totalSearches: number;
  totalClicks: number;
  clickThroughRate: number;
  abandonmentRate: number;
  topCategories: { category: string; count: number }[];
  topQueries: { query: string; count: number }[];
  avgSearchToApplyDays: number;
  topFilters: { filter: string; count: number }[];
}

export const SEARCH_CATEGORY_LABELS: Record<string, string> = {
  GRANTS: "Grants",
  LOANS: "Loans",
  TAX_CREDITS: "Tax Credits",
  REBATES: "Rebates",
  LOCAL_PROGRAMS: "Government Programs",
  BUSINESS_FUNDING: "Business Incentives",
  FREEBIES: "Community Programs",
  MARKETPLACE_DEALS: "Marketplace Deals",
  LIQUIDATION: "Liquidation",
  AUCTIONS: "Auctions",
  DISCOUNTS: "Coupons & Discounts",
  CONTRACTOR_SUPPLIES: "Construction Materials",
  TOOLS_EQUIPMENT: "Equipment",
  VEHICLES_TRAILERS: "Vehicles",
  HOUSING_PROPERTY: "Property",
};

export const DISCOVERY_DISCLAIMER =
  "Search results are estimates. LootFinder never submits applications on your behalf.";
