import type { VerificationBadgeStatus } from "@/generated/prisma/client";
import {
  determineBadgeStatus,
  buildEvidenceFromOpportunity,
  overallConfidence,
  detectAllConflicts,
  buildFreshnessData,
  identifyMissingInfo,
  calculateCompleteness,
} from "@/lib/vee";
import type { VerificationSummary, CanonicalEvidenceRecord } from "./types";
import { VERIFICATION_TRUTH_VERSION } from "./version";
import { badgeToStatus } from "./states";
import { projectDbEvidence, filterLiveEvidence, countIndependentGroups } from "./evidence";
import { calculateVerificationConfidence } from "./confidence";
import { aggregateFreshness, calculateFreshness, expectedUpdateFreqDays } from "./freshness";
import { projectDbConflict, countCriticalConflicts } from "./conflicts";
import { computeSourceTrustScore, getSourceTrustInput } from "./source-trust";
import { fieldToClaimType } from "./evidence";

export interface BuildSummaryInput {
  opportunityId: string;
  opportunity: {
    title: string;
    summary: string;
    estimatedValue: number;
    eligibility: string;
    deadline?: Date | null;
    sourceUrl?: string | null;
    isOfficialSource: boolean;
    hasVerifiedOrg: boolean;
    createdAt: Date;
    updatedAt: Date;
    source?: {
      id: string;
      name: string;
      type: string;
      isVerified: boolean;
      trustLevel: string;
      updateFrequency: string;
      url?: string | null;
      reputation?: string;
    } | null;
    savedLootStatus?: string | null;
  };
  verification?: {
    badgeStatus: VerificationBadgeStatus;
    confidenceScore: number;
    lastVerifiedAt: Date | null;
  } | null;
  evidenceRecords: Array<{
    id: string;
    opportunityId: string;
    sourceId: string | null;
    title: string;
    claimType: import("@/generated/prisma/client").EvidenceClaimType;
    field: string;
    value: string;
    sourceUrl: string | null;
    sourceName: string;
    isPrimary: boolean;
    confidence: number;
    isSynthetic: boolean;
    independenceGroup: string | null;
    capturedAt: Date;
    notes: string;
  }>;
  conflicts: Array<{
    id: string;
    field: string;
    label: string;
    sourceAName: string;
    sourceAValue: string;
    sourceBName: string;
    sourceBValue: string;
    isResolved: boolean;
    detectedAt: Date;
    recommendation?: string;
  }>;
  sourceTrustScore?: number;
}

export function buildVerificationSummary(input: BuildSummaryInput): VerificationSummary {
  const isOfficial = input.opportunity.isOfficialSource;
  let evidence: CanonicalEvidenceRecord[] = input.evidenceRecords.map((r) =>
    projectDbEvidence(r, isOfficial),
  );

  if (evidence.length === 0) {
    const built = buildEvidenceFromOpportunity({
      title: input.opportunity.title,
      summary: input.opportunity.summary,
      estimatedValue: input.opportunity.estimatedValue,
      eligibility: input.opportunity.eligibility,
      deadline: input.opportunity.deadline,
      sourceUrl: input.opportunity.sourceUrl,
      isOfficialSource: input.opportunity.isOfficialSource,
      source: input.opportunity.source,
    });
    evidence = built.map((e, i) => ({
      id: `derived-${i}`,
      opportunityId: input.opportunityId,
      sourceId: input.opportunity.source?.id ?? null,
      evidenceType: e.claimType === "ESTIMATED_VALUE" ? "THIRD_PARTY_REFERENCE" as const : "OFFICIAL_WEBPAGE" as const,
      claimTypes: [fieldToClaimType(e.field)],
      title: e.title,
      sourceUrl: e.sourceUrl,
      sourceOrganization: e.sourceName,
      retrievedAt: new Date(),
      reliability: isOfficial ? "PRIMARY_OFFICIAL" : "RELIABLE_SECONDARY",
      independenceGroup: input.opportunity.source?.id ?? e.sourceName,
      excerpt: e.value.slice(0, 200),
      isSynthetic: false,
      field: e.field,
      value: e.value,
    }));
  }

  const liveEvidence = filterLiveEvidence(evidence);
  const syntheticCount = evidence.length - liveEvidence.length;
  const conflictSummaries = input.conflicts
    .filter((c) => !c.isResolved)
    .map(projectDbConflict);
  const openConflictCount = conflictSummaries.length;
  const criticalCount = countCriticalConflicts(conflictSummaries);

  const completeness = calculateCompleteness(input.opportunity);
  const missingInfo = identifyMissingInfo(input.opportunity);

  const sourceTrustScore =
    input.sourceTrustScore ??
    (input.opportunity.source
      ? computeSourceTrustScore(
          getSourceTrustInput({
            ...input.opportunity.source,
            opportunityCount: 1,
          }),
        )
      : 50);

  const freqDays = expectedUpdateFreqDays(input.opportunity.source?.updateFrequency);
  const freshnessResults = liveEvidence.map((e) =>
    calculateFreshness({
      claimType: e.claimTypes[0],
      lastVerifiedAt: input.verification?.lastVerifiedAt,
      lastModifiedAt: input.opportunity.updatedAt,
      expectedUpdateFreqDays: freqDays,
    }),
  );
  const freshness =
    freshnessResults.length > 0
      ? aggregateFreshness(freshnessResults)
      : calculateFreshness({
          lastVerifiedAt: input.verification?.lastVerifiedAt,
          lastModifiedAt: input.opportunity.updatedAt,
          expectedUpdateFreqDays: freqDays,
        });

  const legacyFreshness = buildFreshnessData({
    createdAt: input.opportunity.createdAt,
    updatedAt: input.opportunity.updatedAt,
    lastVerified: input.verification?.lastVerifiedAt,
    expectedUpdateFreq: input.opportunity.source?.updateFrequency?.toLowerCase(),
  });

  const confidence = calculateVerificationConfidence({
    evidence: liveEvidence,
    sourceTrustScore,
    completeness,
    freshness,
    conflictCount: openConflictCount,
    criticalConflictCount: criticalCount,
  });

  const evidenceConf = overallConfidence(
    liveEvidence.map((e) => ({
      title: e.title,
      claimType: e.legacyClaimType ?? "THIRD_PARTY",
      field: e.field,
      value: e.value,
      sourceName: e.sourceOrganization ?? "",
      sourceUrl: e.sourceUrl ?? undefined,
      isPrimary: e.reliability === "PRIMARY_OFFICIAL",
      confidence: confidence.score,
    })),
  );

  const badgeStatus =
    input.verification?.badgeStatus ??
    determineBadgeStatus({
      isOfficialSource: input.opportunity.isOfficialSource,
      hasVerifiedOrg: input.opportunity.hasVerifiedOrg,
      sourceCount: countIndependentGroups(liveEvidence),
      evidenceCount: liveEvidence.length,
      confidenceScore: confidence.score || evidenceConf,
      daysSinceVerified: input.verification?.lastVerifiedAt
        ? (Date.now() - input.verification.lastVerifiedAt.getTime()) / (24 * 60 * 60 * 1000)
        : null,
      hasConflicts: openConflictCount > 0,
      completenessScore: completeness,
      isArchived: input.opportunity.savedLootStatus === "ARCHIVED",
    });

  const status = badgeToStatus(
    badgeStatus,
    openConflictCount > 0,
    freshness.status === "STALE" || freshness.status === "EXPIRED" || legacyFreshness.isStale,
  );

  const verifiedClaims = liveEvidence.map((e) => ({
    claimType: e.claimTypes[0]!,
    status: "SUPPORTED" as const,
    confidence: confidence.score,
    value: e.value,
  }));

  const unresolvedClaims = confidence.missingClaims.map((c) => ({
    claimType: c,
    status: "MISSING" as const,
    confidence: 0,
  }));

  return {
    opportunityId: input.opportunityId,
    status,
    badgeStatus,
    confidence,
    freshness,
    verifiedClaims,
    unresolvedClaims,
    conflicts: conflictSummaries,
    officialEvidenceCount: liveEvidence.filter((e) => e.reliability === "PRIMARY_OFFICIAL").length,
    independentEvidenceCount: countIndependentGroups(liveEvidence),
    syntheticEvidenceCount: syntheticCount,
    lastVerifiedAt: input.verification?.lastVerifiedAt,
    nextReviewAt: freshness.nextReviewAt,
    reasons: confidence.reasons,
    warnings: confidence.warnings,
    missingInformation: missingInfo.map((m) => m.impact),
    version: VERIFICATION_TRUTH_VERSION,
  };
}

/** Re-export conflict detection for verify pipeline */
export { detectAllConflicts };
