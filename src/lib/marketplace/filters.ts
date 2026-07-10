import type { ListingFilters } from "./types";
import { conditionMeetsMinimum } from "./estimation";

export interface FilterableListing {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  estimatedSavings: number;
  estimatedMarketValue?: number;
  distanceMiles?: number | null;
  location?: string;
  condition: string;
  brand: string;
  ageYears?: number | null;
  sellerType: string;
  pickupShipping: string;
  negotiable: boolean;
  listingDate: Date;
  confidenceScore: number;
  dealRating: string;
  status: string;
}

export function filterListings(
  listings: FilterableListing[],
  filters: ListingFilters
): FilterableListing[] {
  return listings.filter((l) => {
    if (l.status !== "ACTIVE") return false;
    if (filters.maxDistance != null && (l.distanceMiles ?? 999) > filters.maxDistance) return false;
    if (filters.maxPrice != null && l.price > filters.maxPrice) return false;
    if (filters.minSavings != null && l.estimatedSavings < filters.minSavings) return false;
    if (filters.category && l.category !== filters.category) return false;
    if (filters.brand && !l.brand.toLowerCase().includes(filters.brand.toLowerCase())) return false;
    if (filters.maxAgeYears != null && (l.ageYears ?? 0) > filters.maxAgeYears) return false;
    if (filters.sellerType && l.sellerType !== filters.sellerType) return false;
    if (filters.pickupOnly && !["PICKUP_ONLY", "BOTH"].includes(l.pickupShipping)) return false;
    if (filters.shippingAvailable && !["SHIPPING_AVAILABLE", "BOTH"].includes(l.pickupShipping)) return false;
    if (filters.negotiable && !l.negotiable) return false;
    if (filters.minConfidence != null && l.confidenceScore < filters.minConfidence) return false;
    if (filters.dealRating && l.dealRating !== filters.dealRating) return false;
    if (filters.recentlyListedDays != null) {
      const cutoff = Date.now() - filters.recentlyListedDays * 24 * 60 * 60 * 1000;
      if (l.listingDate.getTime() < cutoff) return false;
    }
    if (filters.query) {
      const q = filters.query.toLowerCase();
      const haystack = `${l.title} ${l.description} ${l.brand}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (filters.condition) {
      if (!conditionMeetsMinimum(l.condition, filters.condition)) return false;
    }
    return true;
  });
}

export function sortListings(
  listings: FilterableListing[],
  sortBy: "savings" | "price" | "distance" | "confidence" | "date" = "savings"
): FilterableListing[] {
  const sorted = [...listings];
  switch (sortBy) {
    case "price":
      return sorted.sort((a, b) => a.price - b.price);
    case "distance":
      return sorted.sort((a, b) => (a.distanceMiles ?? 999) - (b.distanceMiles ?? 999));
    case "confidence":
      return sorted.sort((a, b) => b.confidenceScore - a.confidenceScore);
    case "date":
      return sorted.sort((a, b) => b.listingDate.getTime() - a.listingDate.getTime());
    default:
      return sorted.sort((a, b) => b.estimatedSavings - a.estimatedSavings);
  }
}
