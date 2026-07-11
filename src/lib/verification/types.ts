import type { VerificationBadgeStatus, EvidenceClaimType } from "@/generated/prisma/client";

export type VerificationStatus =
  | "UNVERIFIED"
  | "PENDING"
  | "PARTIALLY_VERIFIED"
  | "VERIFIED_OFFICIAL"
  | "VERIFIED_MULTI_SOURCE"
  | "CONFLICTED"
  | "STALE"
  | "UNABLE_TO_VERIFY"
  | "INVALID"
  | "ARCHIVED";

export type VerificationClaimType =
  | "PROGRAM_EXISTS"
  | "PROGRAM_STATUS"
  | "FUNDING_AMOUNT"
  | "DEADLINE"
  | "ELIGIBILITY"
  | "GEOGRAPHIC_SCOPE"
  | "APPLICATION_METHOD"
  | "REQUIRED_DOCUMENTS"
  | "FEES"
  | "INTEREST_RATE"
  | "CONTRACT_TERM"
  | "REBATE_AMOUNT"
  | "LISTING_PRICE"
  | "MARKET_VALUE_ESTIMATE"
  | "SOURCE_IDENTITY"
  | "CONTACT_INFORMATION";

export type ClaimVerificationStatus =
  | "UNVERIFIED"
  | "SUPPORTED"
  | "CONFLICTED"
  | "STALE"
  | "MISSING";

export type EvidenceType =
  | "OFFICIAL_WEBPAGE"
  | "OFFICIAL_DOCUMENT"
  | "GOVERNMENT_DATASET"
  | "PROGRAM_GUIDELINES"
  | "APPLICATION_FORM"
  | "PUBLIC_ANNOUNCEMENT"
  | "PRESS_RELEASE"
  | "MANUFACTURER_PAGE"
  | "UTILITY_PAGE"
  | "FINANCIAL_INSTITUTION_PAGE"
  | "USER_DOCUMENT"
  | "USER_CONFIRMATION"
  | "SCREENSHOT"
  | "THIRD_PARTY_REFERENCE"
  | "AUTOMATED_OBSERVATION"
  | "SYNTHETIC_DEMO";

export type EvidenceReliability =
  | "PRIMARY_OFFICIAL"
  | "PRIMARY_AUTHORIZED"
  | "RELIABLE_SECONDARY"
  | "SUPPORTING"
  | "USER_PROVIDED"
  | "UNVERIFIED"
  | "LOW_RELIABILITY"
  | "SYNTHETIC";

export type VerificationConfidenceBand =
  | "VERY_HIGH"
  | "HIGH"
  | "MODERATE"
  | "LOW"
  | "VERY_LOW"
  | "NONE";

export type ConflictSeverity = "CRITICAL" | "MATERIAL" | "MODERATE" | "MINOR";
export type ConflictStatus = "OPEN" | "RESOLVED" | "UNRESOLVED";

export type FreshnessStatus = "CURRENT" | "AGING" | "STALE" | "EXPIRED" | "UNKNOWN";

export interface CanonicalEvidenceRecord {
  id: string;
  opportunityId: string;
  sourceId?: string | null;
  evidenceType: EvidenceType;
  claimTypes: VerificationClaimType[];
  title: string;
  sourceUrl?: string | null;
  sourceOrganization?: string | null;
  publishedAt?: Date | null;
  retrievedAt: Date;
  reliability: EvidenceReliability;
  independenceGroup?: string | null;
  excerpt?: string | null;
  isSynthetic: boolean;
  legacyClaimType?: EvidenceClaimType;
  field: string;
  value: string;
}

export interface VerificationConfidenceResult {
  score: number;
  band: VerificationConfidenceBand;
  version: string;
  evidenceQuality: number;
  evidenceCoverage: number;
  freshness: number;
  sourceReliability: number;
  independence: number;
  conflictPenalty: number;
  missingClaimPenalty: number;
  reasons: string[];
  warnings: string[];
  missingClaims: VerificationClaimType[];
}

export interface FreshnessResult {
  status: FreshnessStatus;
  score: number;
  lastVerifiedAt?: Date | null;
  nextReviewAt?: Date | null;
  reason: string;
}

export interface ConflictSummary {
  id: string;
  claimType: VerificationClaimType;
  severity: ConflictSeverity;
  status: ConflictStatus;
  evidenceIds: string[];
  summary: string;
  detectedAt: Date;
}

export interface VerificationClaimSummary {
  claimType: VerificationClaimType;
  status: ClaimVerificationStatus;
  confidence: number;
  value?: string;
}

export interface VerificationSummary {
  opportunityId: string;
  status: VerificationStatus;
  badgeStatus: VerificationBadgeStatus;
  confidence: VerificationConfidenceResult;
  freshness: FreshnessResult;
  verifiedClaims: VerificationClaimSummary[];
  unresolvedClaims: VerificationClaimSummary[];
  conflicts: ConflictSummary[];
  officialEvidenceCount: number;
  independentEvidenceCount: number;
  syntheticEvidenceCount: number;
  lastVerifiedAt?: Date | null;
  nextReviewAt?: Date | null;
  reasons: string[];
  warnings: string[];
  missingInformation: string[];
  version: string;
}

export interface VerificationTrustInput {
  opportunityId: string;
  confidenceScore: number;
  freshnessScore: number;
  conflictCount: number;
  verificationStatus: VerificationStatus;
  isStale: boolean;
}

export interface SourceTrustInput {
  sourceId: string;
  isOfficial: boolean;
  isVerified: boolean;
  trustLevel: string;
  updateFrequency: string;
  hasUrl: boolean;
  opportunityCount: number;
  brokenLinkRate: number;
}
