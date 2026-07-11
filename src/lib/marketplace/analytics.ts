import type { MarketplaceAnalytics } from "./types";

export interface PurchaseRecord {
  purchasePrice: number;
  estimatedSavings: number;
  category: string;
  brand: string;
  distanceMiles?: number | null;
  searchTerm?: string;
}

export function aggregateAnalytics(purchases: PurchaseRecord[]): MarketplaceAnalytics {
  if (purchases.length === 0) {
    return {
      averageSavings: 0,
      averagePurchasePrice: 0,
      favoriteCategories: [],
      favoriteBrands: [],
      averageDistanceMiles: 0,
      totalPurchases: 0,
      bestSearchTerms: [],
    };
  }

  const avgSavings = purchases.reduce((s, p) => s + p.estimatedSavings, 0) / purchases.length;
  const avgPrice = purchases.reduce((s, p) => s + p.purchasePrice, 0) / purchases.length;
  const distances = purchases.filter((p) => p.distanceMiles != null).map((p) => p.distanceMiles!);
  const avgDist = distances.length > 0 ? distances.reduce((a, b) => a + b, 0) / distances.length : 0;

  const catCounts = countBy(purchases.map((p) => p.category));
  const brandCounts = countBy(purchases.filter((p) => p.brand).map((p) => p.brand));
  const termCounts = countBy(purchases.filter((p) => p.searchTerm).map((p) => p.searchTerm!));

  return {
    averageSavings: Math.round(avgSavings),
    averagePurchasePrice: Math.round(avgPrice),
    favoriteCategories: toRanked(catCounts),
    favoriteBrands: toRanked(brandCounts).map((b) => ({ brand: b.category, count: b.count })),
    averageDistanceMiles: Math.round(avgDist * 10) / 10,
    totalPurchases: purchases.length,
    bestSearchTerms: toRanked(termCounts).map((t) => t.category),
  };
}

function countBy(items: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item, (map.get(item) ?? 0) + 1);
  }
  return map;
}

function toRanked(map: Map<string, number>): { category: string; count: number }[] {
  return [...map.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export interface HistoryEvent {
  eventType: string;
  field: string;
  previousValue: string;
  newValue: string;
  createdAt: Date;
}

export function summarizePriceHistory(events: HistoryEvent[]): {
  priceChanges: number;
  lastPrice: number | null;
  trend: "down" | "up" | "stable" | "unknown";
} {
  const priceEvents = events.filter((e) => e.eventType === "PRICE_CHANGED");
  if (priceEvents.length === 0) {
    return { priceChanges: 0, lastPrice: null, trend: "unknown" };
  }
  const last = priceEvents[0];
  const lastPrice = parseFloat(last.newValue) || null;
  const first = priceEvents[priceEvents.length - 1];
  const firstPrice = parseFloat(first.previousValue || first.newValue) || 0;

  let trend: "down" | "up" | "stable" = "stable";
  if (lastPrice != null) {
    if (lastPrice < firstPrice) trend = "down";
    else if (lastPrice > firstPrice) trend = "up";
  }

  return { priceChanges: priceEvents.length, lastPrice, trend };
}
