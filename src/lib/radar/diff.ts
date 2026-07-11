import type { OpportunityDelta } from "./types";
import type { DetectedChange } from "./types";

export function generateDeltaReport(change: DetectedChange): OpportunityDelta {
  let changeStr = `${change.beforeValue} → ${change.afterValue}`;

  if (change.field === "estimatedValue" && change.changeAmount != null) {
    const sign = change.changeAmount >= 0 ? "+" : "";
    changeStr = `${sign}$${change.changeAmount.toLocaleString()}`;
  }

  return {
    field: change.field,
    label: change.label,
    yesterday: change.beforeValue,
    today: change.afterValue,
    change: changeStr,
    impact: change.impact,
    recommendation: change.recommendation,
  };
}

export function generateDiffs(changes: DetectedChange[]): OpportunityDelta[] {
  return changes.map(generateDeltaReport);
}

export function diffTypeForField(field: string, before: string, after: string): string {
  if (field === "estimatedValue") {
    return Number(after) > Number(before) ? "funding_increase" : "funding_decrease";
  }
  if (field === "deadline") {
    const b = before ? new Date(before).getTime() : 0;
    const a = after ? new Date(after).getTime() : 0;
    return a > b ? "deadline_extension" : "deadline_reduction";
  }
  if (field === "eligibility") return "eligibility_change";
  if (field === "summary") return "requirements_change";
  if (field === "riskLevel") return "risk_change";
  return "modified";
}

export function highlightDiffFields(deltas: OpportunityDelta[]): {
  added: OpportunityDelta[];
  removed: OpportunityDelta[];
  modified: OpportunityDelta[];
} {
  return {
    added: deltas.filter((d) => !d.yesterday && d.today),
    removed: deltas.filter((d) => d.yesterday && !d.today),
    modified: deltas.filter((d) => d.yesterday && d.today),
  };
}
