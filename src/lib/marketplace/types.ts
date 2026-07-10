import type {
  ListingCategory,
  ListingCondition,
  DealRating,
  SellerType,
  PickupShipping,
  PriceAlertType,
  WishlistUrgency,
  SavedListingStatus,
} from "@/generated/prisma/client";

export type {
  ListingCategory,
  ListingCondition,
  DealRating,
  SellerType,
  PickupShipping,
  PriceAlertType,
  WishlistUrgency,
  SavedListingStatus,
};

export interface MarketValueInput {
  price: number;
  category: ListingCategory;
  condition: ListingCondition;
  brand?: string;
  model?: string;
  ageYears?: number | null;
  accessories?: string[];
  comparables?: { price: number; isVerified?: boolean }[];
  retailPrice?: number | null;
  verifiedSalePrice?: number | null;
}

export interface MarketValueResult {
  estimatedValue: number;
  confidenceScore: number;
  method: string;
  factors: string[];
  isVerified: boolean;
}

export interface DealBreakdown {
  askingPrice: number;
  estimatedValue: number;
  estimatedSavings: number;
  percentDifference: number;
  conditionImpact: string;
  marketConfidence: number;
  rating: DealRating;
  reasonsFor: string[];
  reasonsAgainst: string[];
  unknownFactors: string[];
}

export interface ListingFilters {
  maxDistance?: number;
  maxPrice?: number;
  minSavings?: number;
  category?: ListingCategory;
  condition?: ListingCondition;
  brand?: string;
  maxAgeYears?: number;
  sellerType?: SellerType;
  pickupOnly?: boolean;
  shippingAvailable?: boolean;
  negotiable?: boolean;
  recentlyListedDays?: number;
  minConfidence?: number;
  dealRating?: DealRating;
  query?: string;
}

export interface WishlistCriteria {
  name: string;
  keywords: string[];
  categories: ListingCategory[];
  targetPrice?: number | null;
  maxDistanceMiles?: number | null;
  preferredBrands: string[];
  minCondition: ListingCondition;
  urgency: WishlistUrgency;
  savingsThreshold?: number | null;
}

export interface ListingForMatch {
  id: string;
  title: string;
  category: ListingCategory;
  price: number;
  estimatedSavings: number;
  distanceMiles?: number | null;
  brand: string;
  condition: ListingCondition;
  dealRating: DealRating;
  confidenceScore: number;
}

export interface ComparisonItem {
  id: string;
  title: string;
  price: number;
  estimatedValue: number;
  distanceMiles?: number | null;
  condition: ListingCondition;
  brand: string;
  estimatedTotalCost: number;
  confidenceScore: number;
  dealRating: DealRating;
  tradeoffs: string[];
}

export interface OpportunityCostInput {
  purchasePrice: number;
  travelCost?: number;
  taxes?: number;
  fees?: number;
  repairs?: number;
  estimatedMarketValue: number;
  isResale?: boolean;
}

export interface OpportunityCostResult {
  purchasePrice: number;
  travelCost: number;
  taxes: number;
  fees: number;
  repairs: number;
  estimatedTotalCost: number;
  estimatedMarketValue: number;
  estimatedMargin: number | null;
  labels: Record<string, "estimate" | "confirmed">;
}

export interface MarketplaceAnalytics {
  averageSavings: number;
  averagePurchasePrice: number;
  favoriteCategories: { category: string; count: number }[];
  favoriteBrands: { brand: string; count: number }[];
  averageDistanceMiles: number;
  totalPurchases: number;
  bestSearchTerms: string[];
}

export const LISTING_CATEGORY_LABELS: Record<ListingCategory, string> = {
  CONSUMER_GOODS: "Consumer Goods",
  TOOLS: "Tools",
  CONSTRUCTION_EQUIPMENT: "Construction Equipment",
  VEHICLES: "Vehicles",
  TRAILERS: "Trailers",
  FURNITURE: "Furniture",
  ELECTRONICS: "Electronics",
  COLLECTIBLES: "Collectibles",
  HOME_IMPROVEMENT: "Home Improvement",
  APPLIANCES: "Appliances",
  OUTDOOR_EQUIPMENT: "Outdoor Equipment",
  BUSINESS_EQUIPMENT: "Business Equipment",
  OFFICE_FURNITURE: "Office Furniture",
  INDUSTRIAL_EQUIPMENT: "Industrial Equipment",
  BUILDING_MATERIALS: "Building Materials",
  MUSICAL_INSTRUMENTS: "Musical Instruments",
  PHOTOGRAPHY_EQUIPMENT: "Photography Equipment",
  SPORTS_EQUIPMENT: "Sports Equipment",
  FARM_EQUIPMENT: "Farm Equipment",
  RESTAURANT_EQUIPMENT: "Restaurant Equipment",
};

export const CONDITION_LABELS: Record<ListingCondition, string> = {
  NEW: "New",
  LIKE_NEW: "Like New",
  GOOD: "Good",
  FAIR: "Fair",
  POOR: "Poor",
  FOR_PARTS: "For Parts",
  UNKNOWN: "Unknown",
};

export const DEAL_RATING_LABELS: Record<DealRating, string> = {
  LEGENDARY: "Legendary Deal",
  EXCELLENT: "Excellent",
  GOOD: "Good",
  FAIR: "Fair",
  OVERPRICED: "Overpriced",
  UNKNOWN: "Unknown",
};

export const DEAL_RATING_COLORS: Record<DealRating, string> = {
  LEGENDARY: "text-purple-600 dark:text-purple-400",
  EXCELLENT: "text-emerald-600 dark:text-emerald-400",
  GOOD: "text-green-600 dark:text-green-400",
  FAIR: "text-amber-600 dark:text-amber-400",
  OVERPRICED: "text-red-600 dark:text-red-400",
  UNKNOWN: "text-muted-foreground",
};

export const SAVED_STATUS_LABELS: Record<SavedListingStatus, string> = {
  WATCHING: "Watching",
  INTERESTED: "Interested",
  CONTACTED: "Contacted",
  OFFER_MADE: "Offer Made",
  PURCHASED: "Purchased",
  PASSED: "Passed",
  EXPIRED: "Expired",
  SOLD: "Sold",
  ARCHIVED: "Archived",
};

export const VALUE_ESTIMATE_DISCLAIMER =
  "Market values are estimates based on available data. Verified sale prices are distinguished from heuristic estimates. Always inspect items before purchase.";

export const CATEGORY_RETAIL_MULTIPLIERS: Partial<Record<ListingCategory, number>> = {
  TOOLS: 1.4,
  VEHICLES: 1.15,
  TRAILERS: 1.2,
  ELECTRONICS: 1.25,
  FURNITURE: 1.3,
  APPLIANCES: 1.2,
  CONSTRUCTION_EQUIPMENT: 1.35,
  FARM_EQUIPMENT: 1.3,
};

export const CONDITION_MULTIPLIERS: Record<ListingCondition, number> = {
  NEW: 1.0,
  LIKE_NEW: 0.9,
  GOOD: 0.75,
  FAIR: 0.55,
  POOR: 0.35,
  FOR_PARTS: 0.2,
  UNKNOWN: 0.7,
};
