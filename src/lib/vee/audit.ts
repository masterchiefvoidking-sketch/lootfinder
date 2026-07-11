import type { VerificationEventType } from "./types";

export interface AuditEntry {
  eventType: VerificationEventType;
  title: string;
  description: string;
  previousValue?: string;
  newValue?: string;
  timestamp: Date;
}

export function formatAuditEntry(entry: AuditEntry): string {
  const parts = [entry.title];
  if (entry.previousValue && entry.newValue) {
    parts.push(`${entry.previousValue} → ${entry.newValue}`);
  }
  if (entry.description) parts.push(entry.description);
  return parts.join(" — ");
}

export const EVENT_TYPE_LABELS: Record<VerificationEventType, string> = {
  OPPORTUNITY_CREATED: "Opportunity created",
  VERIFICATION_PERFORMED: "Verification performed",
  SOURCE_UPDATED: "Source updated",
  CONFLICT_DETECTED: "Conflict detected",
  EVIDENCE_ADDED: "Evidence added",
  EVIDENCE_REMOVED: "Evidence removed",
  CONFIDENCE_CHANGED: "Confidence changed",
  STATUS_CHANGED: "Verification status changed",
  FRESHNESS_UPDATED: "Freshness updated",
  USER_REPORT: "User report submitted",
};
