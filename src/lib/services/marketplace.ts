import { prisma } from "@/lib/prisma";
import type {
  ListingCategory,
  ListingCondition,
  DealRating,
  SellerType,
  PickupShipping,
  SavedListingStatus,
  PriceAlertType,
} from "@/generated/prisma/client";
import {
  estimateMarketValue,
  rateDeal,
  filterListings,
  sortListings,
  findWishlistMatches,
  generateAlerts,
  compareListings,
  highlightTradeoffs,
  calculateOpportunityCost,
  calculateTravelCost,
  isWorthDriving,
  aggregateAnalytics,
  normalizeListingTitle,
  detectDuplicate,
  canTransitionStatus,
  type ListingFilters,
  type WishlistCriteria,
  type MarketplaceAnalytics,
  type DealBreakdown,
} from "@/lib/marketplace";
import { requireProfileScope, whereProfileOwned } from "@/lib/auth/profile-scope";
import { publishNotification } from "@/lib/notifications";
import { parseJsonArray } from "@/lib/utils";

async function publishPriceAlertNotification(
  profileId: string | null | undefined,
  alert: { id: string; listingId?: string | null; title: string; message: string },
) {
  if (!profileId) return;
  const profile = await prisma.userProfile.findUnique({
    where: { id: profileId },
    select: { userId: true },
  });
  if (!profile) return;
  await publishNotification({
    userId: profile.userId,
    profileId,
    type: "MARKETPLACE_PRICE_ALERT",
    category: "OPPORTUNITY",
    priority: "MEDIUM",
    title: alert.title,
    message: alert.message,
    source: alert.listingId ? { type: "LISTING", id: alert.listingId } : null,
    action: alert.listingId
      ? { label: "View listing", url: `/marketplace/listings/${alert.listingId}` }
      : { label: "View alerts", url: "/marketplace/alerts" },
    dedupe: { key: `price-alert:${alert.id}` },
  });
}

export async function analyzeAndRateListing(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    include: { comparables: true, priceEstimates: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!listing) return null;

  const estimate = estimateMarketValue({
    price: listing.price,
    category: listing.category,
    condition: listing.condition,
    brand: listing.brand,
    model: listing.model,
    ageYears: listing.ageYears,
    accessories: parseJsonArray(listing.accessories),
    comparables: listing.comparables.map((c) => ({ price: c.price, isVerified: c.isVerified })),
    retailPrice: listing.priceEstimates[0]?.retailPrice,
    verifiedSalePrice: listing.priceEstimates[0]?.verifiedSale,
  });

  const { rating, explanation, breakdown } = rateDeal(
    listing.price,
    estimate.estimatedValue,
    estimate.confidenceScore,
    {
      condition: listing.condition,
      distanceMiles: listing.distanceMiles,
      negotiable: listing.negotiable,
      comparablesCount: listing.comparables.length,
      brand: listing.brand,
      ageYears: listing.ageYears,
    }
  );

  await prisma.priceEstimate.create({
    data: {
      listingId,
      estimatedValue: estimate.estimatedValue,
      confidenceScore: estimate.confidenceScore,
      method: estimate.method,
      factors: JSON.stringify(estimate.factors),
      isVerified: estimate.isVerified,
    },
  });

  const updated = await prisma.listing.update({
    where: { id: listingId },
    data: {
      estimatedMarketValue: estimate.estimatedValue,
      estimatedSavings: Math.max(0, estimate.estimatedValue - listing.price),
      dealRating: rating,
      confidenceScore: estimate.confidenceScore,
      ratingExplanation: explanation,
    },
  });

  return { listing: updated, estimate, breakdown };
}

export async function createListing(data: {
  title: string;
  description?: string;
  category: ListingCategory;
  price: number;
  seller?: string;
  sellerType?: SellerType;
  location?: string;
  distanceMiles?: number;
  condition?: ListingCondition;
  brand?: string;
  model?: string;
  ageYears?: number;
  pickupShipping?: PickupShipping;
  negotiable?: boolean;
  listingUrl?: string;
  sourceId?: string;
  importMethod?: string;
}) {
  const normalizedTitle = normalizeListingTitle(data.title);
  const existing = await prisma.listing.findMany({
    select: { id: true, normalizedTitle: true },
    take: 500,
  });
  const dup = detectDuplicate(normalizedTitle, existing);

  const listing = await prisma.listing.create({
    data: {
      title: data.title,
      description: data.description ?? "",
      category: data.category,
      price: data.price,
      seller: data.seller ?? "",
      sellerType: data.sellerType ?? "UNKNOWN",
      location: data.location ?? "",
      distanceMiles: data.distanceMiles,
      condition: data.condition ?? "UNKNOWN",
      brand: data.brand ?? "",
      model: data.model ?? "",
      ageYears: data.ageYears,
      pickupShipping: data.pickupShipping ?? "UNKNOWN",
      negotiable: data.negotiable ?? false,
      listingUrl: data.listingUrl,
      sourceId: data.sourceId,
      normalizedTitle,
      importMethod: data.importMethod ?? "manual",
    },
  });

  await prisma.listingHistory.create({
    data: {
      listingId: listing.id,
      eventType: "CREATED",
      newValue: data.price.toString(),
      explanation: dup.isDuplicate ? `Possible duplicate of ${dup.matchId}` : "Listing created",
    },
  });

  await analyzeAndRateListing(listing.id);
  return { listing, possibleDuplicateId: dup.isDuplicate ? dup.matchId : undefined };
}

export async function updateListingPrice(listingId: string, newPrice: number) {
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing) return null;

  await prisma.listingHistory.create({
    data: {
      listingId,
      eventType: "PRICE_CHANGED",
      field: "price",
      previousValue: listing.price.toString(),
      newValue: newPrice.toString(),
    },
  });

  await prisma.listing.update({
    where: { id: listingId },
    data: { price: newPrice },
  });

  const alerts = generateAlerts({
    listingId,
    title: listing.title,
    price: newPrice,
    previousPrice: listing.price,
    estimatedSavings: listing.estimatedSavings,
    dealRating: listing.dealRating,
  });

  for (const a of alerts) {
    const created = await prisma.priceAlert.create({
      data: {
        listingId,
        alertType: a.alertType,
        title: a.title,
        message: a.message,
        threshold: a.threshold,
        isTriggered: true,
        triggeredAt: new Date(),
      },
    });
    await publishPriceAlertNotification(created.profileId, created);
  }

  return analyzeAndRateListing(listingId);
}

export async function getMarketplaceListings(filters: ListingFilters = {}, sortBy: "savings" | "price" | "distance" | "confidence" | "date" = "savings") {
  const listings = await prisma.listing.findMany({
    where: { status: "ACTIVE" },
    include: { photos: { take: 1 }, source: true, comparables: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const mapped = listings.map((l) => ({
    id: l.id,
    title: l.title,
    description: l.description,
    category: l.category,
    price: l.price,
    estimatedSavings: l.estimatedSavings,
    distanceMiles: l.distanceMiles,
    condition: l.condition,
    brand: l.brand,
    ageYears: l.ageYears,
    sellerType: l.sellerType,
    pickupShipping: l.pickupShipping,
    negotiable: l.negotiable,
    listingDate: l.listingDate,
    confidenceScore: l.confidenceScore,
    dealRating: l.dealRating,
    status: l.status,
    estimatedMarketValue: l.estimatedMarketValue,
    location: l.location,
    seller: l.seller,
    listingUrl: l.listingUrl,
    sourceName: l.source?.name,
    photoUrl: l.photos[0]?.url,
  }));

  const filtered = filterListings(mapped, filters);
  return sortListings(filtered, sortBy);
}

export async function getListingDetail(id: string) {
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      photos: true,
      comparables: true,
      priceEstimates: { orderBy: { createdAt: "desc" }, take: 5 },
      history: { orderBy: { createdAt: "desc" }, take: 20 },
      travelEstimates: { orderBy: { createdAt: "desc" }, take: 1 },
      notes: { orderBy: { createdAt: "desc" } },
      source: true,
    },
  });
  if (!listing) return null;

  const { breakdown } = rateDeal(
    listing.price,
    listing.estimatedMarketValue,
    listing.confidenceScore,
    {
      condition: listing.condition,
      distanceMiles: listing.distanceMiles,
      negotiable: listing.negotiable,
      comparablesCount: listing.comparables.length,
      brand: listing.brand,
      ageYears: listing.ageYears,
    }
  );

  let travel = listing.travelEstimates[0];
  if (!travel && listing.distanceMiles) {
    const calc = calculateTravelCost({ distanceMiles: listing.distanceMiles });
    travel = {
      id: "calc",
      listingId: id,
      distanceMiles: calc.distanceMiles,
      drivingMinutes: calc.drivingMinutes,
      fuelCost: calc.fuelCost,
      timeCost: calc.timeCost,
      totalTravelCost: calc.totalTravelCost,
      costPerMile: calc.costPerMile,
      isEstimate: true,
      createdAt: new Date(),
    };
  }

  const worthDriving = travel
    ? isWorthDriving(listing.estimatedSavings, travel.totalTravelCost)
    : null;

  const opportunity = calculateOpportunityCost({
    purchasePrice: listing.price,
    travelCost: travel?.totalTravelCost,
    estimatedMarketValue: listing.estimatedMarketValue,
  });

  return { listing, breakdown, travel, worthDriving, opportunity };
}

export async function saveListing(listingId: string, status: SavedListingStatus = "WATCHING", profileId?: string) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.savedListing.upsert({
    where: { listingId_profileId: { listingId, profileId: pid } },
    create: { listingId, profileId: pid, status },
    update: { status },
  });
}

export async function updateSavedListingStatus(
  savedId: string,
  newStatus: SavedListingStatus
) {
  const saved = await prisma.savedListing.findUnique({ where: { id: savedId } });
  if (!saved) return null;
  if (!canTransitionStatus(saved.status, newStatus)) {
    return { error: `Cannot transition from ${saved.status} to ${newStatus}` };
  }
  return prisma.savedListing.update({
    where: { id: savedId },
    data: { status: newStatus },
  });
}

export async function getSavedListings(profileId?: string) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.savedListing.findMany({
    where: whereProfileOwned(pid),
    include: { listing: { include: { photos: { take: 1 } } } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createWishlist(data: {
  name: string;
  keywords?: string[];
  categories?: ListingCategory[];
  targetPrice?: number;
  maxDistanceMiles?: number;
  preferredBrands?: string[];
  minCondition?: ListingCondition;
  savingsThreshold?: number;
  profileId?: string;
}) {
  const { profileId: pid } = await requireProfileScope(data.profileId);
  return prisma.wishlist.create({
    data: {
      profileId: pid,
      name: data.name,
      keywords: JSON.stringify(data.keywords ?? []),
      categories: JSON.stringify(data.categories ?? []),
      targetPrice: data.targetPrice,
      maxDistanceMiles: data.maxDistanceMiles,
      preferredBrands: JSON.stringify(data.preferredBrands ?? []),
      minCondition: data.minCondition ?? "UNKNOWN",
      savingsThreshold: data.savingsThreshold,
    },
  });
}

export async function getWishlists(profileId?: string) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.wishlist.findMany({
    where: { ...whereProfileOwned(pid), isActive: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getWishlistMatches(wishlistId: string) {
  const wishlist = await prisma.wishlist.findUnique({ where: { id: wishlistId } });
  if (!wishlist) return [];

  const criteria: WishlistCriteria = {
    name: wishlist.name,
    keywords: parseJsonArray(wishlist.keywords),
    categories: parseJsonArray(wishlist.categories) as ListingCategory[],
    targetPrice: wishlist.targetPrice,
    maxDistanceMiles: wishlist.maxDistanceMiles,
    preferredBrands: parseJsonArray(wishlist.preferredBrands),
    minCondition: wishlist.minCondition,
    urgency: wishlist.urgency,
    savingsThreshold: wishlist.savingsThreshold,
  };

  const listings = await prisma.listing.findMany({
    where: { status: "ACTIVE" },
    take: 500,
  });

  const matches = findWishlistMatches(
    listings.map((l) => ({
      id: l.id,
      title: l.title,
      category: l.category,
      price: l.price,
      estimatedSavings: l.estimatedSavings,
      distanceMiles: l.distanceMiles,
      brand: l.brand,
      condition: l.condition,
      dealRating: l.dealRating,
      confidenceScore: l.confidenceScore,
    })),
    criteria
  );

  if (wishlist.notifyOnMatch) {
    for (const m of matches.slice(0, 3)) {
      const alerts = generateAlerts({
        listingId: m.listing.id,
        title: m.listing.title,
        price: m.listing.price,
        estimatedSavings: m.listing.estimatedSavings,
        dealRating: m.listing.dealRating,
        isNew: true,
        savingsThreshold: wishlist.savingsThreshold ?? undefined,
      });
      for (const a of alerts) {
        const created = await prisma.priceAlert.create({
          data: {
            profileId: wishlist.profileId,
            wishlistId: wishlist.id,
            listingId: m.listing.id,
            alertType: a.alertType,
            title: a.title,
            message: a.message,
            isTriggered: true,
            triggeredAt: new Date(),
          },
        }).catch(() => null);
        if (created) {
          await publishPriceAlertNotification(wishlist.profileId, created);
        }
      }
    }
  }

  return matches;
}

export async function compareListingIds(ids: string[]) {
  const listings = await prisma.listing.findMany({
    where: { id: { in: ids } },
    include: { travelEstimates: { take: 1 } },
  });

  const compared = compareListings(
    listings.map((l) => ({
      id: l.id,
      title: l.title,
      price: l.price,
      estimatedValue: l.estimatedMarketValue,
      distanceMiles: l.distanceMiles,
      condition: l.condition,
      brand: l.brand,
      travelCost: l.travelEstimates[0]?.totalTravelCost ?? (l.distanceMiles ? calculateTravelCost({ distanceMiles: l.distanceMiles }).totalTravelCost : 0),
      confidenceScore: l.confidenceScore,
      dealRating: l.dealRating,
    }))
  );

  return { items: compared, insights: highlightTradeoffs(compared) };
}

export async function getPriceAlerts(profileId?: string, unreadOnly = false) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.priceAlert.findMany({
    where: {
      ...whereProfileOwned(pid),
      ...(unreadOnly ? { isRead: false } : {}),
    },
    include: { listing: true, wishlist: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function markAlertRead(alertId: string) {
  return prisma.priceAlert.update({
    where: { id: alertId },
    data: { isRead: true },
  });
}

export async function getMarketplaceAnalytics(profileId?: string): Promise<MarketplaceAnalytics> {
  const { profileId: pid } = await requireProfileScope(profileId);
  const purchases = await prisma.purchase.findMany({
    where: whereProfileOwned(pid),
    include: { listing: true },
  });

  return aggregateAnalytics(
    purchases.map((p) => ({
      purchasePrice: p.purchasePrice,
      estimatedSavings: p.marketValueAtPurchase - p.purchasePrice,
      category: p.listing.category,
      brand: p.listing.brand,
      distanceMiles: p.listing.distanceMiles,
    }))
  );
}

export async function recordPurchase(data: {
  listingId: string;
  purchasePrice: number;
  travelCost?: number;
  taxes?: number;
  fees?: number;
  repairs?: number;
  isResale?: boolean;
  profileId?: string;
}) {
  const { profileId: pid } = await requireProfileScope(data.profileId);
  const listing = await prisma.listing.findUnique({ where: { id: data.listingId } });
  if (!listing) return null;

  const calc = calculateOpportunityCost({
    purchasePrice: data.purchasePrice,
    travelCost: data.travelCost,
    taxes: data.taxes,
    fees: data.fees,
    repairs: data.repairs,
    estimatedMarketValue: listing.estimatedMarketValue,
    isResale: data.isResale,
  });

  const purchase = await prisma.purchase.create({
    data: {
      listingId: data.listingId,
      profileId: pid,
      purchasePrice: data.purchasePrice,
      travelCost: calc.travelCost,
      taxes: calc.taxes,
      fees: calc.fees,
      repairs: calc.repairs,
      totalCost: calc.estimatedTotalCost,
      marketValueAtPurchase: listing.estimatedMarketValue,
      margin: calc.estimatedMargin,
      isResale: data.isResale ?? false,
    },
  });

  await prisma.listing.update({
    where: { id: data.listingId },
    data: { status: "SOLD" },
  });

  await prisma.listingHistory.create({
    data: {
      listingId: data.listingId,
      eventType: "SOLD",
      explanation: `Purchased for $${data.purchasePrice}`,
    },
  });

  return purchase;
}

export async function addListingNote(listingId: string, content: string, noteType = "general", profileId?: string) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.listingNote.create({
    data: { listingId, profileId: pid, content, noteType },
  });
}

export async function getMarketplaceDashboard() {
  const [listings, alerts, saved, wishlists, analytics] = await Promise.all([
    getMarketplaceListings({}, "savings"),
    getPriceAlerts(undefined, true),
    getSavedListings(),
    getWishlists(),
    getMarketplaceAnalytics(),
  ]);

  const legendary = listings.filter((l) => l.dealRating === "LEGENDARY").length;
  const excellent = listings.filter((l) => l.dealRating === "EXCELLENT").length;

  return {
    listings: listings.slice(0, 20),
    totalActive: listings.length,
    legendaryDeals: legendary,
    excellentDeals: excellent,
    unreadAlerts: alerts.length,
    savedCount: saved.length,
    wishlistCount: wishlists.length,
    analytics,
    alerts: alerts.slice(0, 5),
  };
}

export async function seedMarketplaceListings() {
  const count = await prisma.listing.count();
  if (count > 0) return;

  const sources = await prisma.source.findMany({ take: 3 });
  const sourceId = sources[0]?.id;

  const demos = [
    { title: "DeWalt Table Saw DWE7491RS", category: "TOOLS" as const, price: 350, brand: "DeWalt", model: "DWE7491RS", condition: "GOOD" as const, location: "Austin, TX", distanceMiles: 12, negotiable: true, retail: 649 },
    { title: "7x14 Dump Trailer — Dual Axle", category: "TRAILERS" as const, price: 2800, brand: "Big Tex", model: "14LP", condition: "GOOD" as const, location: "Round Rock, TX", distanceMiles: 18, negotiable: true, retail: 4500 },
    { title: "2018 Ford F-250 Super Duty", category: "VEHICLES" as const, price: 28500, brand: "Ford", model: "F-250", condition: "FAIR" as const, location: "Georgetown, TX", distanceMiles: 25, ageYears: 7, negotiable: true, retail: 35000 },
    { title: "Honda EU2200i Generator", category: "OUTDOOR_EQUIPMENT" as const, price: 750, brand: "Honda", model: "EU2200i", condition: "LIKE_NEW" as const, location: "Cedar Park, TX", distanceMiles: 8, negotiable: false, retail: 1100 },
    { title: "Commercial Refrigerator 2-Door", category: "RESTAURANT_EQUIPMENT" as const, price: 1200, brand: "True", model: "T-49", condition: "GOOD" as const, location: "Pflugerville, TX", distanceMiles: 15, negotiable: true, retail: 2800 },
    { title: "Canon EOS R6 Body Only", category: "PHOTOGRAPHY_EQUIPMENT" as const, price: 1400, brand: "Canon", model: "EOS R6", condition: "LIKE_NEW" as const, location: "Austin, TX", distanceMiles: 5, negotiable: false, retail: 2200 },
    { title: "Scaffolding Set — 24ft Reach", category: "CONSTRUCTION_EQUIPMENT" as const, price: 450, brand: "Werner", condition: "FAIR" as const, location: "Kyle, TX", distanceMiles: 22, negotiable: true, retail: 900 },
    { title: "MacBook Pro 14\" M2 Pro", category: "ELECTRONICS" as const, price: 1100, brand: "Apple", model: "MacBook Pro 14", condition: "GOOD" as const, location: "Austin, TX", distanceMiles: 3, negotiable: false, retail: 1800 },
  ];

  for (const d of demos) {
    const listing = await createListing({
      title: d.title,
      category: d.category,
      price: d.price,
      brand: d.brand,
      model: d.model ?? "",
      condition: d.condition,
      location: d.location,
      distanceMiles: d.distanceMiles,
      negotiable: d.negotiable,
      sourceId,
      importMethod: "manual",
      pickupShipping: "PICKUP_ONLY",
      seller: "Local Seller",
      sellerType: "INDIVIDUAL",
      ageYears: d.ageYears,
    });

    if (d.retail) {
      await prisma.comparableItem.create({
        data: {
          listingId: listing.listing.id,
          title: `${d.brand} ${d.model ?? ""} retail reference`.trim(),
          price: d.retail,
          source: "Retail reference",
          isVerified: false,
        },
      });
      await prisma.priceEstimate.create({
        data: {
          listingId: listing.listing.id,
          estimatedValue: d.retail,
          confidenceScore: 40,
          method: "retail_reference",
          retailPrice: d.retail,
          factors: JSON.stringify(["Retail price reference"]),
        },
      });
      await analyzeAndRateListing(listing.listing.id);
    }
  }

  const { profileId: pid } = await requireProfileScope();
  const existingWishlists = await prisma.wishlist.count({ where: whereProfileOwned(pid) });
  if (existingWishlists === 0) {
    await createWishlist({
      name: "Table Saw",
      keywords: ["table saw", "dewalt", "saw"],
      categories: ["TOOLS"],
      targetPrice: 500,
      maxDistanceMiles: 30,
      profileId: pid,
    });
    await createWishlist({
      name: "Dump Trailer",
      keywords: ["dump trailer", "trailer"],
      categories: ["TRAILERS"],
      targetPrice: 3500,
      maxDistanceMiles: 50,
      profileId: pid,
    });
  }
}
