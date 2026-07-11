import type { CanonicalRoiResult, FinancialValue, RoiStatus } from "./types";
import { addMinor, ZERO_MINOR } from "./money";
import { isConfirmedState, isEstimatedState } from "./states";

function roiPercent(netBenefit: bigint, investment: bigint): { percent: number | null; status: RoiStatus } {
  if (investment <= ZERO_MINOR) {
    if (netBenefit > ZERO_MINOR) return { percent: null, status: "NO_CONFIRMED_INVESTMENT" };
    return { percent: null, status: "NO_CONFIRMED_BENEFIT" };
  }
  const pct = (Number(netBenefit) / Number(investment)) * 100;
  return { percent: Math.round(pct * 10) / 10, status: "OK" };
}

function sumBenefit(values: FinancialValue[], confirmedOnly: boolean): bigint {
  return values
    .filter((v) => v.countsAsBenefit && !v.countsAsLiability)
    .filter((v) => (confirmedOnly ? isConfirmedState(v.state) : isEstimatedState(v.state) || isConfirmedState(v.state)))
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);
}

function sumCosts(values: FinancialValue[], confirmedOnly: boolean): bigint {
  return values
    .filter((v) => v.countsAsCost)
    .filter((v) => (confirmedOnly ? isConfirmedState(v.state) : isEstimatedState(v.state) || isConfirmedState(v.state)))
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);
}

export function calculateCanonicalRoi(
  values: FinancialValue[],
  label: "confirmed" | "estimated",
): CanonicalRoiResult {
  const confirmedOnly = label === "confirmed";
  const received = sumBenefit(
    values.filter((v) => v.valueType !== "PRICE_SAVINGS" && v.valueType !== "DISCOUNT" && v.valueType !== "COUPON"),
    confirmedOnly,
  );
  const saved = sumBenefit(
    values.filter((v) =>
      ["PRICE_SAVINGS", "DISCOUNT", "COUPON", "REBATE", "UTILITY_INCENTIVE"].includes(v.valueType),
    ),
    confirmedOnly,
  );
  const costs = sumCosts(values, confirmedOnly);
  const fees = values
    .filter((v) => v.valueType === "FEE" || v.valueType === "APPLICATION_COST")
    .filter((v) => (confirmedOnly ? isConfirmedState(v.state) : true))
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const netBenefit = received + saved - costs - fees;
  const investment = costs + fees;
  const { percent, status } = roiPercent(netBenefit, investment);

  return {
    percent,
    status,
    netBenefitMinor: netBenefit,
    investmentMinor: investment,
    label,
  };
}

export function aggregateBenefitTotals(values: FinancialValue[]) {
  const confirmedReceived = values
    .filter((v) => v.countsAsBenefit && !v.countsAsLiability && isConfirmedState(v.state))
    .filter((v) => !["PRICE_SAVINGS", "DISCOUNT", "COUPON", "REBATE"].includes(v.valueType))
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const confirmedSaved = values
    .filter((v) => v.countsAsBenefit && isConfirmedState(v.state))
    .filter((v) => ["PRICE_SAVINGS", "DISCOUNT", "COUPON", "REBATE", "UTILITY_INCENTIVE"].includes(v.valueType))
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const confirmedCosts = values
    .filter((v) => v.countsAsCost && isConfirmedState(v.state))
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const estimatedPotential = values
    .filter((v) => v.countsAsBenefit && !v.countsAsLiability && isEstimatedState(v.state))
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const financingSecured = values
    .filter((v) => v.valueType === "LOAN_PROCEEDS" || (v.valueType === "FUNDING" && !v.countsAsBenefit))
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const principalLiability = values
    .filter((v) => v.countsAsLiability)
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const assetEstimated = values
    .filter((v) => v.valueType === "ASSET_VALUE")
    .reduce((s, v) => s + v.amountMinor, ZERO_MINOR);

  const confirmedNet = addMinor(confirmedReceived, confirmedSaved, -confirmedCosts);
  const estimatedNet = addMinor(estimatedPotential, -values.filter((v) => v.countsAsCost && isEstimatedState(v.state)).reduce((s, v) => s + v.amountMinor, ZERO_MINOR));

  return {
    confirmedReceived,
    confirmedSaved,
    confirmedCosts,
    confirmedNet,
    estimatedPotential,
    estimatedNet,
    financingSecured,
    principalLiability,
    assetEstimated,
  };
}
