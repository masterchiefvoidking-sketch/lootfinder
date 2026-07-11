import type {
  CanonicalEvidenceRecord,
  SourceTrustInput,
  VerificationClaimType,
  VerificationConfidenceBand,
  VerificationConfidenceResult,
} from "./types";
import { VERIFICATION_TRUTH_VERSION } from "./version";
import { countIndependentGroups, filterLiveEvidence } from "./evidence";
import { MATERIAL_CLAIM_TYPES } from "./states";
import type { FreshnessResult } from "./types";

function bandFromScore(score: number): VerificationConfidenceBand {
  if (score <= 0) return "NONE";
  if (score >= 85) return "VERY_HIGH";
  if (score >= 70) return "HIGH";
  if (score >= 50) return "MODERATE";
  if (score >= 30) return "LOW";
  return "VERY_LOW";
}

export function calculateVerificationConfidence(input: {
  evidence: CanonicalEvidenceRecord[];
  sourceTrustScore: number;
  completeness: number;
  freshness: FreshnessResult;
  conflictCount: number;
  criticalConflictCount: number;
}): VerificationConfidenceResult {
  const live = filterLiveEvidence(input.evidence);
  const warnings: string[] = [];
  const reasons: string[] = [];

  if (input.evidence.some((e) => e.isSynthetic)) {
    warnings.push("Synthetic demo evidence excluded from live confidence");
  }

  const evidenceQuality =
    live.length === 0
      ? 0
      : Math.round(
          live.reduce((s, e) => {
            const rel =
              e.reliability === "PRIMARY_OFFICIAL"
                ? 100
                : e.reliability === "PRIMARY_AUTHORIZED"
                  ? 85
                  : e.reliability === "RELIABLE_SECONDARY"
                    ? 70
                    : e.reliability === "SUPPORTING"
                      ? 55
                      : e.reliability === "USER_PROVIDED"
                        ? 45
                        : 25;
            return s + rel;
          }, 0) / live.length,
        );

  const coveredClaims = new Set(live.flatMap((e) => e.claimTypes));
  const missingClaims = MATERIAL_CLAIM_TYPES.filter(
    (c) => !coveredClaims.has(c as VerificationClaimType),
  ) as VerificationClaimType[];
  const evidenceCoverage = Math.round(
    ((MATERIAL_CLAIM_TYPES.length - missingClaims.length) / MATERIAL_CLAIM_TYPES.length) * 100,
  );

  const independenceGroups = countIndependentGroups(live);
  const independence = Math.min(100, independenceGroups * 35);

  const conflictPenalty = Math.min(50, input.conflictCount * 12 + input.criticalConflictCount * 20);
  const missingClaimPenalty = Math.min(30, missingClaims.length * 6);

  let score = Math.round(
    evidenceQuality * 0.3 +
      evidenceCoverage * 0.2 +
      input.freshness.score * 0.15 +
      input.sourceTrustScore * 0.15 +
      independence * 0.1 +
      input.completeness * 0.1 -
      conflictPenalty -
      missingClaimPenalty,
  );
  score = Math.min(100, Math.max(0, score));

  if (live.some((e) => e.reliability === "PRIMARY_OFFICIAL")) {
    reasons.push("Official source evidence present");
  }
  if (independenceGroups >= 2) reasons.push(`${independenceGroups} independent evidence families`);
  if (input.conflictCount > 0) warnings.push(`${input.conflictCount} unresolved conflict(s)`);
  if (missingClaims.length > 0) {
    warnings.push(`Missing material claims: ${missingClaims.join(", ")}`);
  }
  if (input.freshness.status === "STALE" || input.freshness.status === "EXPIRED") {
    warnings.push(input.freshness.reason);
  }

  return {
    score,
    band: bandFromScore(score),
    version: VERIFICATION_TRUTH_VERSION,
    evidenceQuality,
    evidenceCoverage,
    freshness: input.freshness.score,
    sourceReliability: input.sourceTrustScore,
    independence,
    conflictPenalty,
    missingClaimPenalty,
    reasons,
    warnings,
    missingClaims,
  };
}

export function sourceTrustFromInput(input: SourceTrustInput): number {
  const official = input.isOfficial ? 100 : input.isVerified ? 75 : 30;
  const historical =
    input.trustLevel === "VERIFIED"
      ? 95
      : input.trustLevel === "HIGH"
        ? 80
        : input.trustLevel === "MEDIUM"
          ? 60
          : 35;
  const updates =
    input.updateFrequency === "DAILY"
      ? 95
      : input.updateFrequency === "WEEKLY"
        ? 80
        : input.updateFrequency === "MONTHLY"
          ? 60
          : 40;
  const completeness = Math.min(100, input.opportunityCount * 10 + (input.hasUrl ? 20 : 0));
  const linkHealth = Math.max(0, 100 - input.brokenLinkRate * 20);
  return Math.round(
    official * 0.25 + historical * 0.2 + updates * 0.15 + completeness * 0.15 + linkHealth * 0.1 + 75 * 0.15,
  );
}
