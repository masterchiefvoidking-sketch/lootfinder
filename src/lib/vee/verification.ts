import type { VerificationBadgeStatus, EvidenceClaimType } from "./types";
import type { EvidenceItem } from "./types";

export interface VerificationInput {
  isOfficialSource: boolean;
  hasVerifiedOrg: boolean;
  sourceCount: number;
  evidenceCount: number;
  confidenceScore: number;
  daysSinceVerified: number | null;
  hasConflicts: boolean;
  completenessScore: number;
  isArchived: boolean;
}

export function determineBadgeStatus(input: VerificationInput): VerificationBadgeStatus {
  if (input.isArchived) return "ARCHIVED_INFORMATION";
  if (input.confidenceScore < 20 && input.evidenceCount === 0) return "UNABLE_TO_VERIFY";
  if (input.isOfficialSource && input.hasVerifiedOrg && input.confidenceScore >= 80) {
    return "OFFICIAL_SOURCE_VERIFIED";
  }
  if (input.sourceCount >= 2 && input.confidenceScore >= 70 && !input.hasConflicts) {
    return "MULTI_SOURCE_VERIFIED";
  }
  if (input.daysSinceVerified !== null && input.daysSinceVerified <= 7 && input.confidenceScore >= 60) {
    return "RECENTLY_VERIFIED";
  }
  if (input.completenessScore >= 50 && input.confidenceScore >= 40) {
    return "PARTIALLY_VERIFIED";
  }
  if (input.evidenceCount === 0) return "VERIFICATION_PENDING";
  return "PARTIALLY_VERIFIED";
}

export function buildEvidenceFromOpportunity(opp: {
  title: string;
  summary: string;
  estimatedValue: number;
  eligibility: string;
  deadline?: Date | null;
  sourceUrl?: string | null;
  isOfficialSource: boolean;
  source?: { name: string; isVerified: boolean; url?: string | null } | null;
}): EvidenceItem[] {
  const items: EvidenceItem[] = [];
  const sourceName = opp.source?.name ?? "Unknown source";

  items.push({
    title: "Opportunity title",
    claimType: opp.isOfficialSource ? "CONFIRMED_FACT" : "THIRD_PARTY",
    field: "title",
    value: opp.title,
    sourceName,
    sourceUrl: opp.sourceUrl ?? opp.source?.url ?? undefined,
    isPrimary: true,
    confidence: opp.isOfficialSource ? 90 : 60,
  });

  items.push({
    title: "Estimated value",
    claimType: "ESTIMATED_VALUE",
    field: "estimatedValue",
    value: `$${opp.estimatedValue.toLocaleString()}`,
    sourceName,
    isPrimary: false,
    confidence: 50,
  });

  if (opp.eligibility) {
    items.push({
      title: "Eligibility criteria",
      claimType: opp.source?.isVerified ? "THIRD_PARTY" : "AUTOMATED_OBSERVATION",
      field: "eligibility",
      value: opp.eligibility,
      sourceName,
      isPrimary: false,
      confidence: opp.source?.isVerified ? 75 : 45,
    });
  }

  if (opp.deadline) {
    items.push({
      title: "Application deadline",
      claimType: opp.isOfficialSource ? "CONFIRMED_FACT" : "THIRD_PARTY",
      field: "deadline",
      value: opp.deadline.toISOString().slice(0, 10),
      sourceName,
      isPrimary: false,
      confidence: opp.isOfficialSource ? 85 : 55,
    });
  }

  if (opp.summary) {
    items.push({
      title: "Program summary",
      claimType: "THIRD_PARTY",
      field: "summary",
      value: opp.summary.slice(0, 200),
      sourceName,
      isPrimary: false,
      confidence: 60,
    });
  }

  return items;
}

export function overallConfidence(evidence: EvidenceItem[]): number {
  if (!evidence.length) return 0;
  const primary = evidence.filter((e) => e.isPrimary);
  const pool = primary.length ? primary : evidence;
  return Math.round(pool.reduce((s, e) => s + e.confidence, 0) / pool.length);
}
