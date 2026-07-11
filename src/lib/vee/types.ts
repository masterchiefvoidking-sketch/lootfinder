import type {
  VerificationBadgeStatus,
  EvidenceClaimType,
  VerificationEventType,
  EvidenceAttachmentType,
  VerificationFeedbackType,
} from "@/generated/prisma/client";

export type {
  VerificationBadgeStatus,
  EvidenceClaimType,
  VerificationEventType,
  EvidenceAttachmentType,
  VerificationFeedbackType,
};

export const VEE_DISCLAIMER =
  "Estimates and inferences are never presented as facts. Confirmed values are clearly distinguished from projections.";

export const BADGE_LABELS: Record<VerificationBadgeStatus, string> = {
  OFFICIAL_SOURCE_VERIFIED: "Official Source Verified",
  MULTI_SOURCE_VERIFIED: "Multi-Source Verified",
  COMMUNITY_VERIFIED: "Community Verified",
  RECENTLY_VERIFIED: "Recently Verified",
  PARTIALLY_VERIFIED: "Partially Verified",
  VERIFICATION_PENDING: "Verification Pending",
  ARCHIVED_INFORMATION: "Archived Information",
  UNABLE_TO_VERIFY: "Unable to Verify",
};

export const CLAIM_TYPE_LABELS: Record<EvidenceClaimType, string> = {
  CONFIRMED_FACT: "Confirmed fact",
  USER_PROVIDED: "User-provided information",
  THIRD_PARTY: "Reliable third-party information",
  AUTOMATED_OBSERVATION: "Automated observation",
  ESTIMATED_VALUE: "Estimated value",
  INFERRED_RELATIONSHIP: "Inferred relationship",
  UNKNOWN: "Unknown information",
};

export interface EvidenceItem {
  title: string;
  claimType: EvidenceClaimType;
  field: string;
  value: string;
  sourceName: string;
  sourceUrl?: string;
  isPrimary: boolean;
  confidence: number;
}

export interface ConflictItem {
  field: string;
  label: string;
  sourceAName: string;
  sourceAValue: string;
  sourceBName: string;
  sourceBValue: string;
  recommendation: string;
}

export interface FreshnessData {
  dateDiscovered: Date;
  lastReviewed: Date | null;
  lastVerified: Date | null;
  lastModified: Date | null;
  expectedUpdateFreq: string;
  stalenessScore: number;
  isStale: boolean;
}

export interface OpportunityHealth {
  verificationQuality: number;
  completeness: number;
  freshness: number;
  sourceReliability: number;
  missingInfoCount: number;
  openQuestionCount: number;
  recentChangeCount: number;
  overallHealth: number;
}

export interface SourceConfidenceInput {
  isOfficial: boolean;
  isVerified: boolean;
  trustLevel: string;
  updateFrequency: string;
  hasUrl: boolean;
  opportunityCount: number;
  brokenLinkRate: number;
}

export interface SourceConfidenceResult {
  overallScore: number;
  factors: Array<{ name: string; score: number; explanation: string }>;
  explanation: string;
}

export interface MissingInfoItem {
  field: string;
  label: string;
  impact: string;
}

export const CHECKABLE_FIELDS = [
  { field: "deadline", label: "Application deadline" },
  { field: "estimatedValue", label: "Funding availability" },
  { field: "eligibility", label: "Eligibility criteria" },
  { field: "requiredDocuments", label: "Required documents" },
  { field: "programStatus", label: "Program status" },
  { field: "contactInfo", label: "Contact information" },
] as const;
