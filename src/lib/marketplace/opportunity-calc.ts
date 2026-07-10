import type { OpportunityCostInput, OpportunityCostResult } from "./types";

export function calculateOpportunityCost(input: OpportunityCostInput): OpportunityCostResult {
  const travelCost = input.travelCost ?? 0;
  const taxes = input.taxes ?? 0;
  const fees = input.fees ?? 0;
  const repairs = input.repairs ?? 0;
  const estimatedTotalCost = input.purchasePrice + travelCost + taxes + fees + repairs;

  let estimatedMargin: number | null = null;
  if (input.isResale) {
    estimatedMargin = input.estimatedMarketValue - estimatedTotalCost;
  }

  return {
    purchasePrice: input.purchasePrice,
    travelCost,
    taxes,
    fees,
    repairs,
    estimatedTotalCost: Math.round(estimatedTotalCost),
    estimatedMarketValue: input.estimatedMarketValue,
    estimatedMargin: estimatedMargin != null ? Math.round(estimatedMargin) : null,
    labels: {
      purchasePrice: "confirmed",
      travelCost: travelCost > 0 ? "estimate" : "confirmed",
      taxes: "estimate",
      fees: "estimate",
      repairs: "estimate",
      estimatedMarketValue: "estimate",
      estimatedMargin: "estimate",
    },
  };
}
