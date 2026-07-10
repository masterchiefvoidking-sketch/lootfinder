import type { WishlistCriteria, ListingForMatch } from "./types";
import { conditionMeetsMinimum } from "./estimation";

const CONDITION_RANK: Record<string, number> = {
  NEW: 0, LIKE_NEW: 1, GOOD: 2, FAIR: 3, POOR: 4, FOR_PARTS: 5, UNKNOWN: 6,
};

export function matchListingToWishlist(
  listing: ListingForMatch,
  wishlist: WishlistCriteria
): { matches: boolean; score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  if (wishlist.categories.length > 0 && !wishlist.categories.includes(listing.category)) {
    return { matches: false, score: 0, reasons: ["Category mismatch"] };
  }
  score += 10;
  reasons.push("Category match");

  if (wishlist.keywords.length > 0) {
    const title = listing.title.toLowerCase();
    const matched = wishlist.keywords.filter((k) => title.includes(k.toLowerCase()));
    if (matched.length === 0) return { matches: false, score: 0, reasons: ["Keywords not found in title"] };
    score += matched.length * 15;
    reasons.push(`Keywords matched: ${matched.join(", ")}`);
  } else {
    score += 5;
  }

  if (wishlist.targetPrice != null && listing.price > wishlist.targetPrice) {
    return { matches: false, score: 0, reasons: [`Price $${listing.price} exceeds target $${wishlist.targetPrice}`] };
  }
  if (wishlist.targetPrice != null) {
    score += 20;
    reasons.push("Within target price");
  }

  if (wishlist.maxDistanceMiles != null && (listing.distanceMiles ?? 999) > wishlist.maxDistanceMiles) {
    return { matches: false, score: 0, reasons: ["Exceeds max distance"] };
  }
  if (wishlist.maxDistanceMiles != null) {
    score += 10;
    reasons.push("Within distance range");
  }

  if (wishlist.preferredBrands.length > 0) {
    const brandMatch = wishlist.preferredBrands.some(
      (b) => listing.brand.toLowerCase().includes(b.toLowerCase())
    );
    if (!brandMatch) return { matches: false, score: 0, reasons: ["Brand not in preferred list"] };
    score += 15;
    reasons.push("Preferred brand");
  }

  if (wishlist.minCondition !== "UNKNOWN") {
    if (!conditionMeetsMinimum(listing.condition, wishlist.minCondition)) {
      return { matches: false, score: 0, reasons: ["Below minimum condition"] };
    }
    score += 10;
    reasons.push("Meets condition requirement");
  }

  if (wishlist.savingsThreshold != null && listing.estimatedSavings < wishlist.savingsThreshold) {
    return { matches: false, score: 0, reasons: ["Savings below threshold"] };
  }
  if (wishlist.savingsThreshold != null) {
    score += 15;
    reasons.push("Meets savings threshold");
  }

  if (listing.dealRating === "LEGENDARY" || listing.dealRating === "EXCELLENT") {
    score += 10;
    reasons.push(`Strong deal rating: ${listing.dealRating}`);
  }

  return { matches: true, score, reasons };
}

export function findWishlistMatches(
  listings: ListingForMatch[],
  wishlist: WishlistCriteria
): { listing: ListingForMatch; score: number; reasons: string[] }[] {
  return listings
    .map((listing) => {
      const result = matchListingToWishlist(listing, wishlist);
      return result.matches ? { listing, score: result.score, reasons: result.reasons } : null;
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => b.score - a.score);
}

export function compareConditions(a: string, b: string): number {
  return (CONDITION_RANK[a] ?? 6) - (CONDITION_RANK[b] ?? 6);
}
