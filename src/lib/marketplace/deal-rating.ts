import type { DealRating, DealBreakdown } from "./types";
import { DEAL_RATING_LABELS } from "./types";

export function calculateSavingsPercent(askingPrice: number, estimatedValue: number): number {
  if (estimatedValue <= 0) return 0;
  return Math.round(((estimatedValue - askingPrice) / estimatedValue) * 100);
}

export function rateDeal(
  askingPrice: number,
  estimatedValue: number,
  confidenceScore: number,
  extras: {
    condition?: string;
    distanceMiles?: number | null;
    negotiable?: boolean;
    comparablesCount?: number;
    brand?: string;
    ageYears?: number | null;
  } = {}
): { rating: DealRating; explanation: string; breakdown: DealBreakdown } {
  const savings = estimatedValue - askingPrice;
  const pct = calculateSavingsPercent(askingPrice, estimatedValue);
  const reasonsFor: string[] = [];
  const reasonsAgainst: string[] = [];
  const unknownFactors: string[] = [];

  if (estimatedValue <= 0 || confidenceScore < 15) {
    unknownFactors.push("Market value could not be reliably estimated");
    return {
      rating: "UNKNOWN",
      explanation: "Insufficient pricing data to rate this deal. Research comparable sales independently.",
      breakdown: buildBreakdown(askingPrice, estimatedValue, savings, pct, confidenceScore, "UNKNOWN", reasonsFor, reasonsAgainst, unknownFactors, extras),
    };
  }

  if (pct >= 40 && confidenceScore >= 50) {
    reasonsFor.push(`${pct}% below estimated market value`);
    if (extras.negotiable) reasonsFor.push("Seller indicates price is negotiable");
  } else if (pct >= 25) {
    reasonsFor.push(`Estimated ${pct}% savings vs market`);
  } else if (pct >= 10) {
    reasonsFor.push(`Moderate savings of ~${pct}%`);
  } else if (pct >= 0) {
    reasonsFor.push("Near market value — limited upside");
  } else {
    reasonsAgainst.push(`Asking price exceeds estimated value by ${Math.abs(pct)}%`);
  }

  if (confidenceScore >= 70) reasonsFor.push(`High confidence estimate (${confidenceScore}%)`);
  else if (confidenceScore < 40) {
    reasonsAgainst.push(`Low confidence estimate (${confidenceScore}%)`);
    unknownFactors.push("Limited comparable data available");
  }

  if (extras.distanceMiles != null && extras.distanceMiles > 50) {
    reasonsAgainst.push(`Pickup distance: ${Math.round(extras.distanceMiles)} miles`);
  } else if (extras.distanceMiles != null && extras.distanceMiles <= 15) {
    reasonsFor.push("Close enough for convenient pickup");
  }

  if (extras.condition === "POOR" || extras.condition === "FOR_PARTS") {
    reasonsAgainst.push(`Condition: ${extras.condition} — repair costs may apply`);
    unknownFactors.push("Repair and inspection costs not included");
  }

  if (!extras.brand) unknownFactors.push("Brand not identified");
  if (extras.ageYears == null) unknownFactors.push("Item age unknown");
  if ((extras.comparablesCount ?? 0) === 0) unknownFactors.push("No comparable listings found");

  let rating: DealRating;
  if (pct < 0) rating = "OVERPRICED";
  else if (pct >= 40 && confidenceScore >= 50) rating = "LEGENDARY";
  else if (pct >= 25) rating = "EXCELLENT";
  else if (pct >= 10) rating = "GOOD";
  else rating = "FAIR";

  const explanation = explainRating(rating, pct, confidenceScore);

  return {
    rating,
    explanation,
    breakdown: buildBreakdown(askingPrice, estimatedValue, savings, pct, confidenceScore, rating, reasonsFor, reasonsAgainst, unknownFactors, extras),
  };
}

function buildBreakdown(
  askingPrice: number,
  estimatedValue: number,
  savings: number,
  pct: number,
  confidence: number,
  rating: DealRating,
  reasonsFor: string[],
  reasonsAgainst: string[],
  unknownFactors: string[],
  extras: { condition?: string }
): DealBreakdown {
  const condImpact =
    extras.condition && extras.condition !== "UNKNOWN"
      ? `Condition (${extras.condition}) applied to value estimate`
      : "Condition impact unknown";

  return {
    askingPrice,
    estimatedValue,
    estimatedSavings: Math.round(savings),
    percentDifference: pct,
    conditionImpact: condImpact,
    marketConfidence: confidence,
    rating,
    reasonsFor,
    reasonsAgainst,
    unknownFactors,
  };
}

export function explainRating(rating: DealRating, pct: number, confidence: number): string {
  switch (rating) {
    case "LEGENDARY":
      return `${DEAL_RATING_LABELS.LEGENDARY}: ~${pct}% below estimated market value with ${confidence}% confidence. Verify condition and authenticity before buying.`;
    case "EXCELLENT":
      return `${DEAL_RATING_LABELS.EXCELLENT}: Strong estimated savings (~${pct}%). Worth investigating if category and condition match your needs.`;
    case "GOOD":
      return `${DEAL_RATING_LABELS.GOOD}: Moderate savings (~${pct}%). A reasonable deal if travel and inspection costs are acceptable.`;
    case "FAIR":
      return `${DEAL_RATING_LABELS.FAIR}: Near market value. Consider waiting for a better price unless urgency is high.`;
    case "OVERPRICED":
      return `${DEAL_RATING_LABELS.OVERPRICED}: Asking price appears above estimated market value. Negotiate or pass.`;
    default:
      return `${DEAL_RATING_LABELS.UNKNOWN}: Not enough pricing data to rate confidently.`;
  }
}
