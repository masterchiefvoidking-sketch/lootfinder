import type { VerificationBadgeStatus } from "@/generated/prisma/client";
import type { VerificationStatus } from "./types";

export function badgeToStatus(
  badge: VerificationBadgeStatus,
  hasConflicts: boolean,
  isStale: boolean,
): VerificationStatus {
  if (hasConflicts) return "CONFLICTED";
  if (isStale && badge !== "ARCHIVED_INFORMATION") return "STALE";
  switch (badge) {
    case "OFFICIAL_SOURCE_VERIFIED":
      return "VERIFIED_OFFICIAL";
    case "MULTI_SOURCE_VERIFIED":
      return "VERIFIED_MULTI_SOURCE";
    case "PARTIALLY_VERIFIED":
    case "RECENTLY_VERIFIED":
    case "COMMUNITY_VERIFIED":
      return "PARTIALLY_VERIFIED";
    case "VERIFICATION_PENDING":
      return "PENDING";
    case "UNABLE_TO_VERIFY":
      return "UNABLE_TO_VERIFY";
    case "ARCHIVED_INFORMATION":
      return "ARCHIVED";
    default:
      return "UNVERIFIED";
  }
}

export function statusLabel(status: VerificationStatus): string {
  const labels: Record<VerificationStatus, string> = {
    UNVERIFIED: "Unverified",
    PENDING: "Verification pending",
    PARTIALLY_VERIFIED: "Partially verified",
    VERIFIED_OFFICIAL: "Verified — official source",
    VERIFIED_MULTI_SOURCE: "Verified — multiple sources",
    CONFLICTED: "Conflicting evidence",
    STALE: "Stale — review needed",
    UNABLE_TO_VERIFY: "Unable to verify",
    INVALID: "Invalid or misrepresented",
    ARCHIVED: "Archived",
  };
  return labels[status];
}

export const MATERIAL_CLAIM_TYPES = [
  "PROGRAM_STATUS",
  "FUNDING_AMOUNT",
  "DEADLINE",
  "ELIGIBILITY",
  "REBATE_AMOUNT",
  "LISTING_PRICE",
] as const;
