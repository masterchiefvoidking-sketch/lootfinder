import type { ROIMetrics, ValueStatus } from "./types";
import {
  aggregateFinancialValues,
  dollarsToMinor,
  minorToDollars,
  type FinancialValue,
} from "@/lib/finance";
import { mapLegacyValueStatus } from "@/lib/finance/states";

export interface FinancialRecord {
  amount: number;
  status: ValueStatus;
  hoursInvested?: number;
  moneyInvested?: number;
}

export interface ApplicationStats {
  submitted: number;
  won: number;
  lost: number;
}

export function sumByStatus(
  records: FinancialRecord[],
  status?: ValueStatus
): number {
  return records
    .filter((r) => !status || r.status === status)
    .reduce((s, r) => s + r.amount, 0);
}

function recordsToValues(
  earned: FinancialRecord[],
  saved: FinancialRecord[],
  invested: number,
): FinancialValue[] {
  const values: FinancialValue[] = [];
  for (const [i, r] of earned.entries()) {
    values.push({
      amountMinor: dollarsToMinor(r.amount),
      currency: "USD",
      state: mapLegacyValueStatus(r.status) === "CONFIRMED" ? "RECEIVED" : mapLegacyValueStatus(r.status),
      valueType: "GRANT",
      confidence: r.status === "CONFIRMED" ? "HIGH" : "MEDIUM",
      sourceType: "income_record",
      sourceId: `adapter-earned-${i}`,
      countsAsBenefit: true,
      countsAsCost: false,
      countsAsLiability: false,
      label: "Income (adapter)",
    });
  }
  for (const [i, r] of saved.entries()) {
    values.push({
      amountMinor: dollarsToMinor(r.amount),
      currency: "USD",
      state: mapLegacyValueStatus(r.status) === "CONFIRMED" ? "SAVED" : mapLegacyValueStatus(r.status),
      valueType: "PRICE_SAVINGS",
      confidence: r.status === "CONFIRMED" ? "HIGH" : "LOW",
      sourceType: "savings_record",
      sourceId: `adapter-saved-${i}`,
      countsAsBenefit: true,
      countsAsCost: false,
      countsAsLiability: false,
      label: "Savings (adapter)",
    });
  }
  if (invested > 0) {
    values.push({
      amountMinor: dollarsToMinor(invested),
      currency: "USD",
      state: "CONFIRMED",
      valueType: "APPLICATION_COST",
      confidence: "MEDIUM",
      sourceType: "opportunity",
      sourceId: "adapter-invested",
      countsAsBenefit: false,
      countsAsCost: true,
      countsAsLiability: false,
      label: "Investment (adapter)",
    });
  }
  return values;
}

/** @deprecated Use getFinancialSummaryForProfile from @/lib/finance */
export function calculateROI(
  earned: FinancialRecord[],
  saved: FinancialRecord[],
  invested: number,
  hours: number,
  apps: ApplicationStats
): ROIMetrics {
  const summary = aggregateFinancialValues(recordsToValues(earned, saved, invested), hours);
  const approvalRate = apps.submitted > 0 ? Math.round((apps.won / apps.submitted) * 100) : 0;
  const allAmounts = [...earned, ...saved].map((r) => r.amount);
  const averageOpportunityValue =
    allAmounts.length > 0 ? Math.round(allAmounts.reduce((a, b) => a + b, 0) / allAmounts.length) : 0;

  return {
    estimatedRoi: summary.estimatedRoiPercent ?? 0,
    confirmedRoi: summary.confirmedRoiPercent ?? 0,
    estimatedSavings: minorToDollars(summary.estimatedPotentialValue),
    confirmedSavings: minorToDollars(summary.confirmedMoneySaved),
    moneyEarned: minorToDollars(summary.confirmedMoneyReceived + summary.estimatedPotentialValue),
    moneyEarnedConfirmed: minorToDollars(summary.confirmedMoneyReceived),
    moneySaved: minorToDollars(summary.confirmedMoneySaved + summary.estimatedPotentialValue),
    moneySavedConfirmed: minorToDollars(summary.confirmedMoneySaved),
    moneyInvested: minorToDollars(summary.confirmedCosts),
    hoursInvested: summary.hoursInvested,
    applicationsSubmitted: apps.submitted,
    applicationsWon: apps.won,
    approvalRate,
    averageOpportunityValue,
    averageTimePerOpportunity: apps.submitted > 0 ? Math.round((hours / apps.submitted) * 10) / 10 : 0,
    returnPerHour: summary.confirmedReturnPerHourMinor
      ? minorToDollars(summary.confirmedReturnPerHourMinor)
      : 0,
    lifetimeValue: minorToDollars(summary.estimatedNetPotential),
    lifetimeValueConfirmed: minorToDollars(summary.confirmedNetBenefit),
  };
}

export function calculateReturnPerHour(confirmedValue: number, hours: number): number {
  return hours > 0 ? Math.round(confirmedValue / hours) : 0;
}
