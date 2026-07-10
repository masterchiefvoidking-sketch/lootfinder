import type { RadarChangeType, ChangeSeverity } from "./types";
import type { OpportunitySnapshot, DetectedChange } from "./types";

const FIELD_LABELS: Record<string, string> = {
  estimatedValue: "Grant Amount",
  deadline: "Deadline",
  eligibility: "Eligibility",
  summary: "Requirements",
  riskLevel: "Risk Level",
  paperworkBurden: "Paperwork Burden",
  title: "Title",
  category: "Category",
};

const MINOR_CHANGE_THRESHOLD = 0.05;

export function classifyChangeMagnitude(
  field: string,
  before: string | number,
  after: string | number,
): ChangeSeverity {
  if (field === "estimatedValue") {
    const b = Number(before) || 0;
    const a = Number(after) || 0;
    if (b === 0 && a > 0) return "IMPORTANT";
    const pct = b > 0 ? Math.abs((a - b) / b) : 1;
    if (pct >= 0.5) return "CRITICAL";
    if (pct >= 0.2) return "IMPORTANT";
    if (pct >= 0.05) return "USEFUL";
    return "MINOR";
  }

  if (field === "deadline") {
    const b = before ? new Date(String(before)).getTime() : 0;
    const a = after ? new Date(String(after)).getTime() : 0;
    if (!b && a) return "IMPORTANT";
    const diffDays = (a - b) / (24 * 60 * 60 * 1000);
    if (diffDays < -7) return "CRITICAL";
    if (Math.abs(diffDays) >= 7) return "IMPORTANT";
    if (Math.abs(diffDays) >= 1) return "USEFUL";
    return "MINOR";
  }

  if (field === "riskLevel") {
    const riskOrder = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 };
    const b = riskOrder[String(before) as keyof typeof riskOrder] ?? 0;
    const a = riskOrder[String(after) as keyof typeof riskOrder] ?? 0;
    if (a > b) return "IMPORTANT";
    if (a < b) return "USEFUL";
    return "MINOR";
  }

  if (before === after) return "IGNORE";
  if (!before && after) return "USEFUL";
  if (["eligibility", "summary", "title", "category"].includes(field)) return "USEFUL";
  return "MINOR";
}

export function detectChanges(
  before: OpportunitySnapshot,
  after: OpportunitySnapshot,
): DetectedChange[] {
  const changes: DetectedChange[] = [];
  const fields: Array<keyof OpportunitySnapshot> = [
    "estimatedValue",
    "deadline",
    "eligibility",
    "summary",
    "riskLevel",
    "paperworkBurden",
    "title",
    "category",
  ];

  for (const field of fields) {
    const bVal = before[field];
    const aVal = after[field];
    if (String(bVal) === String(aVal)) continue;

    const severity = classifyChangeMagnitude(field, bVal as string | number, aVal as string | number);
    if (severity === "IGNORE" || severity === "MINOR") continue;

    const label = FIELD_LABELS[field] ?? field;
    let changeType: RadarChangeType = "OPPORTUNITY_UPDATED";
    let impact = "Opportunity details changed";
    let recommendation = "Review when convenient";
    let changeAmount: number | undefined;

    if (field === "estimatedValue") {
      changeType = Number(aVal) > Number(bVal) ? "FUNDING_CHANGED" : "FUNDING_CHANGED";
      changeAmount = Number(aVal) - Number(bVal);
      impact = changeAmount > 0 ? "Higher estimated value" : "Lower estimated value";
      recommendation = changeAmount > 0 ? "Review immediately" : "Reassess priority";
    } else if (field === "deadline") {
      changeType = "DEADLINE_CHANGED";
      impact = "Deadline timeline changed";
      recommendation = "Check updated timeline";
    } else if (field === "eligibility") {
      changeType = "ELIGIBILITY_CHANGED";
      impact = "Eligibility requirements changed";
      recommendation = "Verify you still qualify";
    } else if (field === "summary") {
      changeType = "REQUIREMENTS_CHANGED";
      impact = "Requirements updated";
      recommendation = "Review new requirements";
    } else if (field === "riskLevel") {
      const riskOrder: Record<string, number> = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 };
      const bRisk = riskOrder[String(bVal)] ?? 0;
      const aRisk = riskOrder[String(aVal)] ?? 0;
      changeType = aRisk > bRisk ? "RISK_INCREASED" : "RISK_REDUCED";
      impact = changeType === "RISK_INCREASED" ? "Risk level increased" : "Risk level decreased";
      recommendation = changeType === "RISK_INCREASED" ? "Review risk flags" : "May be safer to pursue";
    }

    changes.push({
      changeType,
      severity,
      field,
      label,
      beforeValue: String(bVal ?? ""),
      afterValue: String(aVal ?? ""),
      changeAmount,
      impact,
      recommendation,
    });
  }

  return changes;
}

export function isSignificantChange(severity: ChangeSeverity): boolean {
  return !["IGNORE", "MINOR", "INFORMATIONAL"].includes(severity);
}

export function snapshotFromOpportunity(opp: {
  title: string;
  estimatedValue: number;
  deadline?: Date | null;
  eligibility?: string;
  summary?: string;
  riskLevel?: string;
  paperworkBurden?: number;
  category?: string;
}): OpportunitySnapshot {
  return {
    title: opp.title,
    estimatedValue: opp.estimatedValue,
    deadline: opp.deadline?.toISOString() ?? null,
    eligibility: opp.eligibility ?? "",
    summary: opp.summary ?? "",
    riskLevel: opp.riskLevel ?? "LOW",
    paperworkBurden: opp.paperworkBurden ?? 5,
    category: opp.category ?? "",
    requirements: opp.summary ?? "",
  };
}
