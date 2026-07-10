import type {
  SourceReputation,
  SourceIntelligenceCategory,
  ComplianceStatus,
  CollectionMethod,
  TrustLevel,
} from "@/generated/prisma/client";

export interface SourceMetricsData {
  totalOpportunities: number;
  approvedOpportunities: number;
  rejectedOpportunities: number;
  scamFlags: number;
  averageLootScore: number;
  averageUserRating: number;
  averageValue: number;
  highestValueFound: number;
  avgDaysBetweenFinds: number;
  winRate: number;
  averagePaperwork: number;
  averageEffort: number;
  averageRoiEstimate: number;
  intelligenceScore: number;
}

export interface SourceForRanking {
  id: string;
  name: string;
  url: string | null;
  reputation: SourceReputation;
  trustLevel: TrustLevel;
  popularity: number;
  isActive: boolean;
  complianceStatus: ComplianceStatus;
  primaryCategory: SourceIntelligenceCategory | null;
  country: string;
  stateProvince: string;
  city: string;
  collectionMethod: CollectionMethod;
  metrics?: SourceMetricsData | null;
}

export interface SourceHealthSnapshot {
  sourceId: string;
  sourceName: string;
  healthScore: number;
  productivityRank: number;
  trustScore: number;
  growthRate: number;
  needsReview: boolean;
  intelligenceScore: number;
  totalOpportunities: number;
  averageValue: number;
  winRate: number;
}

export interface SourceRecommendationResult {
  sourceId: string;
  sourceName: string;
  score: number;
  explanation: string;
  factors: string[];
}

export interface SourceRelationshipNode {
  id: string;
  name: string;
  relationType: string;
  children?: SourceRelationshipNode[];
}

export interface ComplianceInfo {
  termsOfUse: string;
  allowedMethods: string[];
  frequencyLimit: string;
  manualReviewRequired: boolean;
  complianceStatus: ComplianceStatus;
  collectionMethod: CollectionMethod;
}

export interface GeographicMatch {
  score: number;
  matched: string[];
  explanation: string;
}

export const REPUTATION_LABELS: Record<SourceReputation, string> = {
  VERIFIED: "Verified",
  COMMUNITY_VERIFIED: "Community Verified",
  OFFICIAL_GOVERNMENT: "Official Government",
  OFFICIAL_MANUFACTURER: "Official Manufacturer",
  KNOWN_RELIABLE: "Known Reliable",
  MIXED_QUALITY: "Mixed Quality",
  UNVERIFIED: "Unverified",
  HIGH_RISK: "High Risk",
  BLOCKED: "Blocked",
};

export const REPUTATION_SCORES: Record<SourceReputation, number> = {
  OFFICIAL_GOVERNMENT: 100,
  OFFICIAL_MANUFACTURER: 95,
  VERIFIED: 90,
  COMMUNITY_VERIFIED: 85,
  KNOWN_RELIABLE: 75,
  MIXED_QUALITY: 50,
  UNVERIFIED: 30,
  HIGH_RISK: 10,
  BLOCKED: 0,
};

export const CATEGORY_LABELS: Record<SourceIntelligenceCategory, string> = {
  GOVERNMENT: "Government",
  FEDERAL: "Federal",
  STATE: "State",
  COUNTY: "County",
  CITY: "City",
  UTILITY: "Utility",
  UNIVERSITY: "University",
  FOUNDATION: "Foundation",
  CORPORATE: "Corporate",
  MANUFACTURER: "Manufacturer",
  RETAILER: "Retailer",
  MARKETPLACE: "Marketplace",
  AUCTION: "Auction",
  LIQUIDATION: "Liquidation",
  BANK: "Bank",
  CREDIT_UNION: "Credit Union",
  NONPROFIT: "Nonprofit",
  INDUSTRY_ASSOCIATION: "Industry Association",
  CONSTRUCTION_SUPPLIER: "Construction Supplier",
  REAL_ESTATE: "Real Estate",
  EMPLOYMENT: "Employment",
  EDUCATION: "Education",
  TAX_INCENTIVES: "Tax Incentives",
  HEALTHCARE: "Healthcare",
  TRAVEL: "Travel",
  REWARDS_PROGRAM: "Rewards Program",
  COUPONS: "Coupons",
  CASHBACK: "Cashback",
  SUBSCRIPTION_OFFERS: "Subscription Offers",
};

export const DISCOVERY_METHOD_LABELS: Record<string, string> = {
  OFFICIAL_DIRECTORY: "Official Directory",
  GOVERNMENT_AGENCY: "Government Agency Listing",
  PUBLIC_API: "Public API",
  RSS_FEED: "RSS Feed",
  USER_SUBMITTED: "User Submitted",
  PARTNER_ORGANIZATION: "Partner Organization",
  INDUSTRY_ASSOCIATION: "Industry Association",
  OPEN_DATA_CATALOG: "Open Data Catalog",
  MANUAL_ADDITION: "Manual Addition",
};

export const COMPLIANCE_STATUS_LABELS: Record<ComplianceStatus, string> = {
  COMPLIANT: "Compliant",
  NEEDS_REVIEW: "Needs Review",
  RESTRICTED: "Restricted",
  BLOCKED: "Blocked",
};

export const ALLOWED_COLLECTION_METHODS: CollectionMethod[] = [
  "OFFICIAL_API",
  "RSS_FEED",
  "CSV_DOWNLOAD",
  "GOVERNMENT_DATASET",
  "MANUAL_IMPORT",
  "EMAIL_NEWSLETTER",
  "BROWSER_PASTE",
  "SAVED_SEARCH_URL",
  "MANUAL",
];
