import type { ConflictItem } from "./types";

export interface SourceValue {
  sourceName: string;
  value: string;
  confidence: number;
}

export function detectConflicts(
  field: string,
  label: string,
  values: SourceValue[],
): ConflictItem | null {
  if (values.length < 2) return null;

  const unique = new Map<string, SourceValue>();
  for (const v of values) {
    const key = v.value.trim().toLowerCase();
    if (!unique.has(key)) unique.set(key, v);
  }

  if (unique.size < 2) return null;

  const entries = [...unique.values()];
  const [a, b] = entries;

  return {
    field,
    label,
    sourceAName: a!.sourceName,
    sourceAValue: a!.value,
    sourceBName: b!.sourceName,
    sourceBValue: b!.value,
    recommendation: "Verify before applying — sources disagree on this field.",
  };
}

export function detectAllConflicts(
  fieldValues: Array<{ field: string; label: string; values: SourceValue[] }>,
): ConflictItem[] {
  const conflicts: ConflictItem[] = [];
  for (const fv of fieldValues) {
    const conflict = detectConflicts(fv.field, fv.label, fv.values);
    if (conflict) conflicts.push(conflict);
  }
  return conflicts;
}

export function formatConflictSummary(conflict: ConflictItem): string {
  return `${conflict.label}: ${conflict.sourceAName} reports ${conflict.sourceAValue}, but ${conflict.sourceBName} reports ${conflict.sourceBValue}. ${conflict.recommendation}`;
}
