import type { ConflictSeverity, ConflictStatus, ConflictSummary, VerificationClaimType } from "./types";
import { fieldToClaimType } from "./evidence";

export interface ConflictInput {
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
}

const CRITICAL_FIELDS = new Set(["deadline", "programStatus", "estimatedValue", "eligibility"]);
const MATERIAL_FIELDS = new Set(["requiredDocuments", "upfrontCost", "contactInfo"]);

function severityForField(field: string): ConflictSeverity {
  if (CRITICAL_FIELDS.has(field)) return "CRITICAL";
  if (MATERIAL_FIELDS.has(field)) return "MATERIAL";
  return "MODERATE";
}

export function detectConflictsFromFieldValues(
  fieldValues: Array<{
    field: string;
    label: string;
    values: Array<{ sourceName: string; value: string; evidenceId?: string }>;
  }>,
): ConflictSummary[] {
  const conflicts: ConflictSummary[] = [];
  for (const fv of fieldValues) {
    const unique = new Map<string, { sourceName: string; value: string; evidenceId?: string }>();
    for (const v of fv.values) {
      const key = v.value.trim().toLowerCase();
      if (!unique.has(key)) unique.set(key, v);
    }
    if (unique.size < 2) continue;
    const entries = [...unique.values()];
    conflicts.push({
      id: `conflict-${fv.field}`,
      claimType: fieldToClaimType(fv.field),
      severity: severityForField(fv.field),
      status: "OPEN",
      evidenceIds: entries.map((e) => e.evidenceId ?? e.sourceName),
      summary: `${fv.label}: ${entries[0]!.sourceName} reports ${entries[0]!.value}, but ${entries[1]!.sourceName} reports ${entries[1]!.value}`,
      detectedAt: new Date(),
    });
  }
  return conflicts;
}

export function projectDbConflict(record: ConflictInput): ConflictSummary {
  return {
    id: record.id,
    claimType: fieldToClaimType(record.field),
    severity: severityForField(record.field),
    status: (record.isResolved ? "RESOLVED" : "OPEN") as ConflictStatus,
    evidenceIds: [record.sourceAName, record.sourceBName],
    summary: `${record.label}: ${record.sourceAName} vs ${record.sourceBName}`,
    detectedAt: record.detectedAt,
  };
}

export function countCriticalConflicts(conflicts: ConflictSummary[]): number {
  return conflicts.filter((c) => c.status === "OPEN" && c.severity === "CRITICAL").length;
}
