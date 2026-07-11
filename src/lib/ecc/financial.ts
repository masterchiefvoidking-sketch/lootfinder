import type { FinancialSnapshot } from "./types";
import type { FinancialSummary } from "@/lib/finance/types";
import { minorToDollars } from "@/lib/finance/money";

export function buildFinancialSnapshotFromSummary(summary: FinancialSummary): FinancialSnapshot {
  const confirmedBenefit = minorToDollars(summary.confirmedNetBenefit);
  const estimatedPipeline = minorToDollars(summary.estimatedPotentialValue);
  const financingSecured = minorToDollars(summary.financingSecured);

  return {
    confirmedValue: confirmedBenefit,
    estimatedPipelineValue: estimatedPipeline,
    confirmedMoneyReceived: minorToDollars(summary.confirmedMoneyReceived),
    confirmedMoneySaved: minorToDollars(summary.confirmedMoneySaved),
    estimatedPotentialValue: estimatedPipeline,
    awardedNotReceived: minorToDollars(summary.awardedValue + summary.receivableValue),
    moneySaved: minorToDollars(summary.confirmedMoneySaved + summary.estimatedPotentialValue),
    moneyEarned: minorToDollars(summary.confirmedMoneyReceived),
    assetsAcquired: minorToDollars(summary.assetValueEstimated),
    fundingSecured: financingSecured,
    roi: summary.confirmedRoiPercent ?? 0,
    returnPerHour: summary.confirmedReturnPerHourMinor
      ? minorToDollars(summary.confirmedReturnPerHourMinor)
      : 0,
    activeFundingRequests: 0,
    estimatedOutstandingValue: Math.max(0, estimatedPipeline - confirmedBenefit),
    currency: summary.currency,
    version: summary.version,
    warnings: summary.warnings,
  };
}

/** @deprecated Use buildFinancialSnapshotFromSummary */
export function buildFinancialSnapshot(data: {
  confirmedValue: number;
  estimatedPipelineValue: number;
  moneySaved: number;
  moneyEarned: number;
  assetsAcquired: number;
  fundingSecured: number;
  totalHoursInvested: number;
  activeFundingRequests: number;
  estimatedOutstandingValue: number;
}): FinancialSnapshot {
  const totalReturn = data.moneySaved + data.moneyEarned;
  const roi =
    data.fundingSecured > 0 ? Math.round((totalReturn / data.fundingSecured) * 100) : 0;
  const returnPerHour =
    data.totalHoursInvested > 0 ? Math.round(totalReturn / data.totalHoursInvested) : 0;

  return {
    confirmedValue: data.confirmedValue,
    estimatedPipelineValue: data.estimatedPipelineValue,
    confirmedMoneyReceived: data.moneyEarned,
    confirmedMoneySaved: data.moneySaved,
    estimatedPotentialValue: data.estimatedPipelineValue,
    awardedNotReceived: 0,
    moneySaved: data.moneySaved,
    moneyEarned: data.moneyEarned,
    assetsAcquired: data.assetsAcquired,
    fundingSecured: data.fundingSecured,
    roi,
    returnPerHour,
    activeFundingRequests: data.activeFundingRequests,
    estimatedOutstandingValue: data.estimatedOutstandingValue,
    currency: "USD",
    version: "financial-truth-v1",
    warnings: [],
  };
}
