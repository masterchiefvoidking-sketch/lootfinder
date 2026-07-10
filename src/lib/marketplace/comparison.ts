import type { ComparisonItem } from "./types";

export interface CompareInput {
  id: string;
  title: string;
  price: number;
  estimatedValue: number;
  distanceMiles?: number | null;
  condition: string;
  brand: string;
  travelCost?: number;
  confidenceScore: number;
  dealRating: string;
}

export function compareListings(items: CompareInput[]): ComparisonItem[] {
  if (items.length === 0) return [];

  const minPrice = Math.min(...items.map((i) => i.price));
  const maxValue = Math.max(...items.map((i) => i.estimatedValue));
  const minDistance = Math.min(...items.map((i) => i.distanceMiles ?? 999));
  const maxConfidence = Math.max(...items.map((i) => i.confidenceScore));

  return items.map((item) => {
    const estimatedTotalCost = item.price + (item.travelCost ?? 0);
    const tradeoffs: string[] = [];

    if (item.price === minPrice) tradeoffs.push("Lowest asking price");
    else tradeoffs.push(`$${item.price - minPrice} more than cheapest option`);

    if (item.estimatedValue === maxValue) tradeoffs.push("Highest estimated market value");
    if (item.distanceMiles === minDistance) tradeoffs.push("Closest pickup distance");
    else if (item.distanceMiles != null) tradeoffs.push(`${Math.round(item.distanceMiles)} mi away`);

    if (item.confidenceScore === maxConfidence) tradeoffs.push("Highest confidence estimate");
    else if (item.confidenceScore < 40) tradeoffs.push("Low confidence — verify pricing independently");

    if (item.dealRating === "LEGENDARY" || item.dealRating === "EXCELLENT") {
      tradeoffs.push(`Strong deal rating (${item.dealRating})`);
    }

    tradeoffs.push(`Total est. cost incl. travel: $${Math.round(estimatedTotalCost)}`);

    return {
      id: item.id,
      title: item.title,
      price: item.price,
      estimatedValue: item.estimatedValue,
      distanceMiles: item.distanceMiles,
      condition: item.condition as ComparisonItem["condition"],
      brand: item.brand,
      estimatedTotalCost: Math.round(estimatedTotalCost),
      confidenceScore: item.confidenceScore,
      dealRating: item.dealRating as ComparisonItem["dealRating"],
      tradeoffs,
    };
  });
}

export function highlightTradeoffs(items: ComparisonItem[]): string[] {
  if (items.length < 2) return ["Add at least two listings to compare tradeoffs"];

  const insights: string[] = [];
  const cheapest = items.reduce((a, b) => (a.price < b.price ? a : b));
  const bestValue = items.reduce((a, b) =>
    (a.estimatedValue - a.estimatedTotalCost) > (b.estimatedValue - b.estimatedTotalCost) ? a : b
  );
  const closest = items.reduce((a, b) =>
    (a.distanceMiles ?? 999) < (b.distanceMiles ?? 999) ? a : b
  );

  if (cheapest.id !== bestValue.id) {
    insights.push(`"${cheapest.title}" has the lowest price, but "${bestValue.title}" may offer better overall value after travel costs.`);
  }
  if (closest.id !== cheapest.id && (closest.distanceMiles ?? 999) < 30) {
    insights.push(`"${closest.title}" is closest — factor travel time against savings.`);
  }
  insights.push("No single option is declared best — review tradeoffs based on your priorities.");

  return insights;
}
