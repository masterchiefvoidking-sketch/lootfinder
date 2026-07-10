import type { ROIMetrics, ValueStatus } from "./types";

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

export function calculateROI(
  earned: FinancialRecord[],
  saved: FinancialRecord[],
  invested: number,
  hours: number,
  apps: ApplicationStats
): ROIMetrics {
  const moneyEarned = sumByStatus(earned);
  const moneyEarnedConfirmed = sumByStatus(earned, "CONFIRMED");
  const moneySaved = sumByStatus(saved);
  const moneySavedConfirmed = sumByStatus(saved, "CONFIRMED");
  const estimatedSavings = sumByStatus(saved, "ESTIMATED") + sumByStatus(saved, "EXPECTED");
  const confirmedSavings = moneySavedConfirmed;

  const totalEstimated = moneyEarned + moneySaved;
  const totalConfirmed = moneyEarnedConfirmed + moneySavedConfirmed;

  const estimatedRoi = invested > 0 ? ((totalEstimated - invested) / invested) * 100 : totalEstimated > 0 ? 100 : 0;
  const confirmedRoi = invested > 0 ? ((totalConfirmed - invested) / invested) * 100 : totalConfirmed > 0 ? 100 : 0;

  const approvalRate = apps.submitted > 0 ? Math.round((apps.won / apps.submitted) * 100) : 0;
  const returnPerHour = hours > 0 ? Math.round(totalConfirmed / hours) : 0;

  const allAmounts = [...earned, ...saved].map((r) => r.amount);
  const averageOpportunityValue =
    allAmounts.length > 0 ? Math.round(allAmounts.reduce((a, b) => a + b, 0) / allAmounts.length) : 0;

  return {
    estimatedRoi: Math.round(estimatedRoi * 10) / 10,
    confirmedRoi: Math.round(confirmedRoi * 10) / 10,
    estimatedSavings: Math.round(estimatedSavings),
    confirmedSavings: Math.round(confirmedSavings),
    moneyEarned: Math.round(moneyEarned),
    moneyEarnedConfirmed: Math.round(moneyEarnedConfirmed),
    moneySaved: Math.round(moneySaved),
    moneySavedConfirmed: Math.round(moneySavedConfirmed),
    moneyInvested: Math.round(invested),
    hoursInvested: Math.round(hours * 10) / 10,
    applicationsSubmitted: apps.submitted,
    applicationsWon: apps.won,
    approvalRate,
    averageOpportunityValue,
    averageTimePerOpportunity: apps.submitted > 0 ? Math.round((hours / apps.submitted) * 10) / 10 : 0,
    returnPerHour,
    lifetimeValue: Math.round(totalEstimated),
    lifetimeValueConfirmed: Math.round(totalConfirmed),
  };
}

export function calculateReturnPerHour(confirmedValue: number, hours: number): number {
  return hours > 0 ? Math.round(confirmedValue / hours) : 0;
}
