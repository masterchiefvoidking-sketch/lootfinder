import type { FinancialValue } from "./types";
import { ZERO_MINOR } from "./money";

export interface ReconciliationIssue {
  code: string;
  severity: "error" | "warning";
  message: string;
  sourceType?: string;
  sourceId?: string;
}

export function reconcileFinancialRecords(values: FinancialValue[]): ReconciliationIssue[] {
  const issues: ReconciliationIssue[] = [];
  const seen = new Map<string, FinancialValue>();

  for (const v of values) {
    const key = `${v.sourceType}:${v.sourceId}:${v.valueType}:${v.state}`;
    if (seen.has(key)) {
      issues.push({
        code: "DUPLICATE_RECORD",
        severity: "error",
        message: `Duplicate financial projection for ${key}`,
        sourceType: v.sourceType,
        sourceId: v.sourceId,
      });
    }
    seen.set(key, v);

    if (v.amountMinor < ZERO_MINOR) {
      issues.push({
        code: "NEGATIVE_AMOUNT",
        severity: "warning",
        message: `Negative amount on ${v.label}`,
        sourceType: v.sourceType,
        sourceId: v.sourceId,
      });
    }

    if (v.valueType === "LOAN_PROCEEDS" && v.countsAsBenefit) {
      issues.push({
        code: "LOAN_AS_EARNED",
        severity: "error",
        message: "Loan proceeds must not count as earned benefit",
        sourceType: v.sourceType,
        sourceId: v.sourceId,
      });
    }

    if (v.valueType === "ASSET_VALUE" && v.countsAsBenefit) {
      issues.push({
        code: "ASSET_AS_CASH",
        severity: "error",
        message: "Asset market value must not count as cash received",
        sourceType: v.sourceType,
        sourceId: v.sourceId,
      });
    }

    if (!v.currency) {
      issues.push({
        code: "MISSING_CURRENCY",
        severity: "error",
        message: "Missing currency",
        sourceType: v.sourceType,
        sourceId: v.sourceId,
      });
    }
  }

  const currencies = new Set(values.map((v) => v.currency));
  if (currencies.size > 1) {
    issues.push({
      code: "MIXED_CURRENCY",
      severity: "warning",
      message: `Mixed currencies: ${[...currencies].join(", ")}`,
    });
  }

  return issues;
}
