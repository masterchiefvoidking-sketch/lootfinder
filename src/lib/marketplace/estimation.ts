import type { MarketValueInput, MarketValueResult } from "./types";
import { CATEGORY_RETAIL_MULTIPLIERS, CONDITION_MULTIPLIERS } from "./types";

const CONDITION_ORDER = ["NEW", "LIKE_NEW", "GOOD", "FAIR", "POOR", "FOR_PARTS", "UNKNOWN"] as const;

export function estimateMarketValue(input: MarketValueInput): MarketValueResult {
  const factors: string[] = [];
  let confidence = 20;
  let baseValue = 0;
  let method = "heuristic";
  let isVerified = false;

  if (input.verifiedSalePrice && input.verifiedSalePrice > 0) {
    baseValue = input.verifiedSalePrice;
    factors.push(`Verified sale price: $${input.verifiedSalePrice}`);
    confidence += 50;
    isVerified = true;
    method = "verified_sale";
  } else if (input.retailPrice && input.retailPrice > 0) {
    baseValue = input.retailPrice;
    factors.push(`Retail reference: $${input.retailPrice}`);
    confidence += 30;
    method = "retail_reference";
  } else if (input.comparables && input.comparables.length > 0) {
    const verified = input.comparables.filter((c) => c.isVerified);
    const pool = verified.length > 0 ? verified : input.comparables;
    baseValue = pool.reduce((s, c) => s + c.price, 0) / pool.length;
    factors.push(`${pool.length} comparable listing(s), avg $${Math.round(baseValue)}`);
    confidence += verified.length > 0 ? 35 : 20;
    method = verified.length > 0 ? "verified_comparables" : "comparable_listings";
    if (verified.length > 0) isVerified = true;
  } else if (input.price > 0) {
    const mult = CATEGORY_RETAIL_MULTIPLIERS[input.category] ?? 1.25;
    baseValue = input.price * mult;
    factors.push(`Heuristic from asking price × ${mult} category factor`);
    confidence += 10;
    method = "price_heuristic";
  }

  if (baseValue <= 0) {
    return {
      estimatedValue: 0,
      confidenceScore: 0,
      method: "insufficient_data",
      factors: ["Insufficient data for market value estimate"],
      isVerified: false,
    };
  }

  const condMult = CONDITION_MULTIPLIERS[input.condition];
  if (input.condition !== "UNKNOWN" && input.condition !== "NEW") {
    baseValue *= condMult;
    factors.push(`Condition (${input.condition}): ×${condMult}`);
    confidence += 10;
  }

  if (input.ageYears != null && input.ageYears > 0) {
    const ageDepreciation = Math.max(0.4, 1 - input.ageYears * 0.05);
    baseValue *= ageDepreciation;
    factors.push(`Age (${input.ageYears}yr): ×${ageDepreciation.toFixed(2)} depreciation`);
    confidence += 5;
  }

  if (input.brand) {
    factors.push(`Brand: ${input.brand}`);
    confidence += 5;
  }
  if (input.model) {
    factors.push(`Model: ${input.model}`);
    confidence += 5;
  }
  if (input.accessories && input.accessories.length > 0) {
    baseValue *= 1 + input.accessories.length * 0.03;
    factors.push(`Accessories included: +${input.accessories.length * 3}%`);
    confidence += 5;
  }

  return {
    estimatedValue: Math.round(baseValue),
    confidenceScore: Math.min(95, Math.round(confidence)),
    method,
    factors,
    isVerified,
  };
}

export function conditionMeetsMinimum(
  actual: string,
  minimum: string
): boolean {
  if (minimum === "UNKNOWN") return true;
  const a = CONDITION_ORDER.indexOf(actual as (typeof CONDITION_ORDER)[number]);
  const m = CONDITION_ORDER.indexOf(minimum as (typeof CONDITION_ORDER)[number]);
  if (a < 0 || m < 0) return true;
  return a <= m;
}
