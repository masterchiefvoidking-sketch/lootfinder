import type { FinancialMetricEvidence, FinancialSummary, FinancialValue } from "./types";
import { isConfirmedState, isTerminalNegative } from "./states";
import { minorToDollars, ZERO_MINOR } from "./money";

export function explainFinancialMetric(
  metric: keyof FinancialSummary | string,
  values: FinancialValue[],
): FinancialMetricEvidence {
  const contributingRecords = values.map((v) => {
    let included = true;
    let reason = "Included in aggregate";

    if (isTerminalNegative(v.state)) {
      included = false;
      reason = `Excluded: terminal state ${v.state}`;
    } else if (metric === "confirmedMoneyReceived" || metric === "confirmedNetBenefit") {
      included = v.countsAsBenefit && isConfirmedState(v.state) && !v.countsAsLiability;
      reason = included ? "Confirmed benefit" : "Not confirmed benefit";
    } else if (metric === "estimatedPotentialValue") {
      included = v.countsAsBenefit && !isConfirmedState(v.state);
      reason = included ? "Estimated potential" : "Not estimated benefit";
    } else if (metric === "principalLiability") {
      included = v.countsAsLiability;
      reason = included ? "Loan liability" : "Not a liability";
    }

    return {
      sourceType: v.sourceType,
      sourceId: v.sourceId,
      amountMinor: v.amountMinor,
      state: v.state,
      included,
      reason,
    };
  });

  return { metric, contributingRecords };
}

export function primaryFinancialExplanation(summary: FinancialSummary): string {
  const confirmed = minorToDollars(summary.confirmedNetBenefit);
  const estimated = minorToDollars(summary.estimatedPotentialValue);
  const parts = [`Confirmed net benefit: ${summary.currency} ${confirmed.toLocaleString()}`];
  if (estimated > 0) parts.push(`Estimated pipeline: ${summary.currency} ${estimated.toLocaleString()}`);
  if (summary.receivableValue > ZERO_MINOR) {
    parts.push(`Receivable: ${summary.currency} ${minorToDollars(summary.receivableValue).toLocaleString()}`);
  }
  return parts.join(" · ");
}
