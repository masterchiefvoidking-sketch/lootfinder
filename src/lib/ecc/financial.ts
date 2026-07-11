import type { FinancialSnapshot } from "./types";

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
  const totalReturn = data.moneySaved + data.moneyEarned + data.confirmedValue;
  const roi =
    data.fundingSecured > 0 ? Math.round((totalReturn / data.fundingSecured) * 100) : 0;
  const returnPerHour =
    data.totalHoursInvested > 0
      ? Math.round(totalReturn / data.totalHoursInvested)
      : 0;

  return {
    confirmedValue: data.confirmedValue,
    estimatedPipelineValue: data.estimatedPipelineValue,
    moneySaved: data.moneySaved,
    moneyEarned: data.moneyEarned,
    assetsAcquired: data.assetsAcquired,
    fundingSecured: data.fundingSecured,
    roi,
    returnPerHour,
    activeFundingRequests: data.activeFundingRequests,
    estimatedOutstandingValue: data.estimatedOutstandingValue,
  };
}
