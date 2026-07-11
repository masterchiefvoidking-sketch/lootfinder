import type { FinancialSummary, FinancialValue } from "./types";
import { aggregateBenefitTotals, calculateCanonicalRoi } from "./roi";
import { calculateReturnPerHour } from "./return-per-hour";
import { isConfirmedState, isEstimatedState, isTerminalNegative } from "./states";
import { FINANCIAL_TRUTH_VERSION, DEFAULT_CURRENCY } from "./version";
import { ZERO_MINOR } from "./money";

export function aggregateFinancialValues(
  values: FinancialValue[],
  hoursInvested: number,
  currency = DEFAULT_CURRENCY,
): FinancialSummary {
  const active = values.filter((v) => !isTerminalNegative(v.state));
  const warnings: string[] = [];
  const missingInputs: string[] = [];

  const currencies = new Set(active.map((v) => v.currency));
  if (currencies.size > 1) {
    warnings.push(`Mixed currencies detected: ${[...currencies].join(", ")}. Totals exclude non-${currency} records.`);
  }
  const scoped = active.filter((v) => v.currency === currency);

  const totals = aggregateBenefitTotals(scoped);
  const confirmedRoi = calculateCanonicalRoi(scoped, "confirmed");
  const estimatedRoi = calculateCanonicalRoi(scoped, "estimated");
  const confirmedRph = calculateReturnPerHour(scoped, hoursInvested, "confirmed");
  const estimatedRph = calculateReturnPerHour(scoped, hoursInvested, "estimated");

  if (hoursInvested <= 0) missingInputs.push("Hours invested not recorded");

  const estimatedPotential = scoped
    .filter((v) => isEstimatedState(v.state) && v.countsAsBenefit && !v.countsAsLiability)
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const expectedValue = scoped
    .filter((v) => v.state === "EXPECTED")
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const approvedValue = scoped
    .filter((v) => v.state === "APPROVED")
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const awardedValue = scoped
    .filter((v) => v.state === "AWARDED")
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const receivableValue = scoped
    .filter((v) => v.state === "RECEIVABLE")
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const confirmedCount = scoped.filter((v) => isConfirmedState(v.state)).length;
  const estimatedCount = scoped.filter((v) => isEstimatedState(v.state)).length;

  if (totals.principalLiability > ZERO_MINOR && totals.confirmedReceived > ZERO_MINOR) {
    warnings.push("Loan principal liability tracked separately from confirmed received benefit");
  }

  return {
    currency,
    estimatedPotentialValue: estimatedPotential,
    expectedValue,
    approvedValue,
    awardedValue,
    receivableValue,
    confirmedMoneyReceived: totals.confirmedReceived,
    confirmedMoneySaved: totals.confirmedSaved,
    confirmedCosts: totals.confirmedCosts,
    confirmedFees: ZERO_MINOR,
    confirmedNetBenefit: totals.confirmedNet,
    estimatedNetPotential: totals.estimatedNet,
    financingSecured: totals.financingSecured,
    principalLiability: totals.principalLiability,
    assetValueEstimated: totals.assetEstimated,
    hoursInvested,
    confirmedRoiPercent: confirmedRoi.percent,
    estimatedRoiPercent: estimatedRoi.percent,
    confirmedReturnPerHourMinor: confirmedRph.amountMinorPerHour,
    estimatedReturnPerHourMinor: estimatedRph.amountMinorPerHour,
    sourceCount: scoped.length,
    confirmedRecordCount: confirmedCount,
    estimatedRecordCount: estimatedCount,
    warnings,
    missingInputs,
    calculatedAt: new Date(),
    version: FINANCIAL_TRUTH_VERSION,
  };
}
