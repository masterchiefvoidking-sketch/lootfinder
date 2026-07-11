import type { VerificationSummary } from "./types";
import { statusLabel } from "./states";

export function primaryVerificationExplanation(summary: VerificationSummary): string {
  const parts = [
    `Verification status: ${statusLabel(summary.status)}`,
    `Verification confidence: ${summary.confidence.band} (${summary.confidence.score})`,
    `Evidence freshness: ${summary.freshness.status}`,
  ];
  if (summary.conflicts.length > 0) {
    parts.push(`${summary.conflicts.length} unresolved conflict(s)`);
  }
  if (summary.syntheticEvidenceCount > 0) {
    parts.push("Synthetic demo evidence excluded");
  }
  return parts.join(" · ");
}

export function explainVerification(summary: VerificationSummary): string {
  const lines = [
    primaryVerificationExplanation(summary),
    ...summary.confidence.reasons.map((r) => `Reason: ${r}`),
    ...summary.confidence.warnings.map((w) => `Warning: ${w}`),
  ];
  if (summary.missingInformation.length > 0) {
    lines.push(`Missing: ${summary.missingInformation.join("; ")}`);
  }
  lines.push(`Version: ${summary.version}`);
  return lines.join("\n");
}
