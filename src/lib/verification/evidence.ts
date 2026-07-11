import type { EvidenceClaimType } from "@/generated/prisma/client";
import type {
  CanonicalEvidenceRecord,
  EvidenceReliability,
  EvidenceType,
  VerificationClaimType,
} from "./types";

export const SYNTHETIC_NOTES_PREFIX = "__SYNTHETIC_DEMO__";

export function isSyntheticEvidence(record: {
  isSynthetic?: boolean;
  notes?: string;
  claimType?: EvidenceClaimType;
}): boolean {
  if (record.isSynthetic === true) return true;
  if (record.notes?.startsWith(SYNTHETIC_NOTES_PREFIX)) return true;
  return false;
}

const FIELD_TO_CLAIM: Record<string, VerificationClaimType> = {
  title: "PROGRAM_EXISTS",
  summary: "PROGRAM_STATUS",
  estimatedValue: "FUNDING_AMOUNT",
  deadline: "DEADLINE",
  eligibility: "ELIGIBILITY",
  locationLimits: "GEOGRAPHIC_SCOPE",
  contactInfo: "CONTACT_INFORMATION",
  requiredDocuments: "REQUIRED_DOCUMENTS",
  upfrontCost: "FEES",
};

export function fieldToClaimType(field: string): VerificationClaimType {
  return FIELD_TO_CLAIM[field] ?? "PROGRAM_STATUS";
}

export function claimTypeToReliability(
  claimType: EvidenceClaimType,
  isOfficial: boolean,
  isSynthetic: boolean,
): EvidenceReliability {
  if (isSynthetic) return "SYNTHETIC";
  if (claimType === "CONFIRMED_FACT" && isOfficial) return "PRIMARY_OFFICIAL";
  if (claimType === "CONFIRMED_FACT") return "PRIMARY_AUTHORIZED";
  if (claimType === "THIRD_PARTY") return "RELIABLE_SECONDARY";
  if (claimType === "USER_PROVIDED") return "USER_PROVIDED";
  if (claimType === "AUTOMATED_OBSERVATION") return "SUPPORTING";
  if (claimType === "ESTIMATED_VALUE") return "UNVERIFIED";
  return "LOW_RELIABILITY";
}

export function legacyClaimToEvidenceType(claimType: EvidenceClaimType): EvidenceType {
  switch (claimType) {
    case "CONFIRMED_FACT":
      return "OFFICIAL_WEBPAGE";
    case "USER_PROVIDED":
      return "USER_DOCUMENT";
    case "AUTOMATED_OBSERVATION":
      return "AUTOMATED_OBSERVATION";
    case "ESTIMATED_VALUE":
      return "THIRD_PARTY_REFERENCE";
    default:
      return "THIRD_PARTY_REFERENCE";
  }
}

export function projectDbEvidence(record: {
  id: string;
  opportunityId: string;
  sourceId: string | null;
  title: string;
  claimType: EvidenceClaimType;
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
}, isOfficialSource: boolean): CanonicalEvidenceRecord {
  const synthetic = isSyntheticEvidence(record);
  return {
    id: record.id,
    opportunityId: record.opportunityId,
    sourceId: record.sourceId,
    evidenceType: synthetic ? "SYNTHETIC_DEMO" : legacyClaimToEvidenceType(record.claimType),
    claimTypes: [fieldToClaimType(record.field)],
    title: record.title,
    sourceUrl: record.sourceUrl,
    sourceOrganization: record.sourceName || null,
    retrievedAt: record.capturedAt,
    reliability: claimTypeToReliability(record.claimType, isOfficialSource, synthetic),
    independenceGroup: record.independenceGroup ?? record.sourceId ?? record.sourceName,
    excerpt: record.value.slice(0, 200),
    isSynthetic: synthetic,
    legacyClaimType: record.claimType,
    field: record.field,
    value: record.value,
  };
}

export function filterLiveEvidence(records: CanonicalEvidenceRecord[]): CanonicalEvidenceRecord[] {
  return records.filter((r) => !r.isSynthetic);
}

export function countIndependentGroups(records: CanonicalEvidenceRecord[]): number {
  const live = filterLiveEvidence(records);
  const groups = new Set(
    live.map((r) => r.independenceGroup ?? r.sourceOrganization ?? r.id),
  );
  return groups.size;
}
