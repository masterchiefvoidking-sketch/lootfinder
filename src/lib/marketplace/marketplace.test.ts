import { describe, it, expect } from "vitest";
import { estimateMarketValue, conditionMeetsMinimum } from "./estimation";
import { rateDeal, calculateSavingsPercent, explainRating } from "./deal-rating";
import { filterListings, sortListings } from "./filters";
import { matchListingToWishlist, findWishlistMatches } from "./wishlist-match";
import { generateAlerts } from "./alerts";
import { compareListings, highlightTradeoffs } from "./comparison";
import { calculateOpportunityCost } from "./opportunity-calc";
import { calculateTravelCost, isWorthDriving } from "./travel";
import { aggregateAnalytics, summarizePriceHistory } from "./analytics";
import { normalizeListingTitle, detectDuplicate, canTransitionStatus } from "./dedup";

describe("Price estimation", () => {
  it("estimates from retail price with condition adjustment", () => {
    const result = estimateMarketValue({
      price: 500,
      category: "TOOLS",
      condition: "GOOD",
      brand: "DeWalt",
      model: "DWE7491RS",
      retailPrice: 649,
    });
    expect(result.estimatedValue).toBeGreaterThan(0);
    expect(result.confidenceScore).toBeGreaterThan(30);
    expect(result.factors.some((f) => f.includes("Retail"))).toBe(true);
  });

  it("uses verified sale price when available", () => {
    const result = estimateMarketValue({
      price: 400,
      category: "ELECTRONICS",
      condition: "GOOD",
      verifiedSalePrice: 550,
    });
    expect(result.isVerified).toBe(true);
    expect(result.method).toBe("verified_sale");
  });

  it("returns insufficient data when no inputs", () => {
    const result = estimateMarketValue({
      price: 0,
      category: "TOOLS",
      condition: "UNKNOWN",
    });
    expect(result.estimatedValue).toBe(0);
    expect(result.confidenceScore).toBe(0);
  });

  it("uses comparables average", () => {
    const result = estimateMarketValue({
      price: 300,
      category: "FURNITURE",
      condition: "GOOD",
      comparables: [
        { price: 500, isVerified: true },
        { price: 600, isVerified: true },
      ],
    });
    expect(result.estimatedValue).toBeGreaterThan(400);
    expect(result.isVerified).toBe(true);
  });
});

describe("Deal rating", () => {
  it("rates legendary deal for high savings and confidence", () => {
    const { rating, breakdown } = rateDeal(350, 649, 70, {
      condition: "GOOD",
      distanceMiles: 10,
      negotiable: true,
      comparablesCount: 2,
      brand: "DeWalt",
    });
    expect(rating).toBe("LEGENDARY");
    expect(breakdown.estimatedSavings).toBeGreaterThan(200);
    expect(breakdown.reasonsFor.length).toBeGreaterThan(0);
  });

  it("rates overpriced when asking exceeds value", () => {
    const { rating } = rateDeal(5000, 3000, 60);
    expect(rating).toBe("OVERPRICED");
  });

  it("returns unknown for low confidence", () => {
    const { rating } = rateDeal(100, 0, 5);
    expect(rating).toBe("UNKNOWN");
  });

  it("calculates savings percent", () => {
    expect(calculateSavingsPercent(350, 649)).toBe(46);
  });

  it("explains each rating", () => {
    expect(explainRating("EXCELLENT", 30, 60)).toContain("Excellent");
    expect(explainRating("FAIR", 5, 50)).toContain("Fair");
  });
});

describe("Wishlist matching", () => {
  const wishlist = {
    name: "Table Saw",
    keywords: ["table saw"],
    categories: ["TOOLS" as const],
    targetPrice: 500,
    maxDistanceMiles: 30,
    preferredBrands: ["DeWalt"],
    minCondition: "GOOD" as const,
    urgency: "MEDIUM" as const,
    savingsThreshold: 100,
  };

  const listing = {
    id: "1",
    title: "DeWalt Table Saw DWE7491RS",
    category: "TOOLS" as const,
    price: 350,
    estimatedSavings: 299,
    distanceMiles: 12,
    brand: "DeWalt",
    condition: "GOOD" as const,
    dealRating: "LEGENDARY" as const,
    confidenceScore: 70,
  };

  it("matches listing to wishlist criteria", () => {
    const result = matchListingToWishlist(listing, wishlist);
    expect(result.matches).toBe(true);
    expect(result.score).toBeGreaterThan(50);
    expect(result.reasons.length).toBeGreaterThan(0);
  });

  it("rejects when price exceeds target", () => {
    const result = matchListingToWishlist({ ...listing, price: 600 }, wishlist);
    expect(result.matches).toBe(false);
  });

  it("finds all matches sorted by score", () => {
    const matches = findWishlistMatches([listing, { ...listing, id: "2", title: "Random Item", category: "VEHICLES" as const }], wishlist);
    expect(matches).toHaveLength(1);
    expect(matches[0].listing.id).toBe("1");
  });
});

describe("Alert generation", () => {
  it("generates price drop alert", () => {
    const alerts = generateAlerts({
      listingId: "1",
      title: "Generator",
      price: 700,
      previousPrice: 800,
      estimatedSavings: 400,
      dealRating: "GOOD",
    });
    expect(alerts.some((a) => a.alertType === "PRICE_DROP")).toBe(true);
  });

  it("generates rare item alert for legendary deals", () => {
    const alerts = generateAlerts({
      listingId: "1",
      title: "Trailer",
      price: 2000,
      estimatedSavings: 2000,
      dealRating: "LEGENDARY",
      isNew: true,
    });
    expect(alerts.some((a) => a.alertType === "RARE_ITEM")).toBe(true);
    expect(alerts.some((a) => a.alertType === "NEW_MATCH")).toBe(true);
  });

  it("generates expiring soon alert", () => {
    const alerts = generateAlerts({
      listingId: "1",
      title: "Saw",
      price: 300,
      estimatedSavings: 200,
      dealRating: "GOOD",
      expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    });
    expect(alerts.some((a) => a.alertType === "EXPIRING_SOON")).toBe(true);
  });
});

describe("Comparison engine", () => {
  const items = [
    { id: "1", title: "Saw A", price: 350, estimatedValue: 649, distanceMiles: 12, condition: "GOOD", brand: "DeWalt", travelCost: 16, confidenceScore: 70, dealRating: "LEGENDARY" },
    { id: "2", title: "Saw B", price: 400, estimatedValue: 600, distanceMiles: 5, condition: "FAIR", brand: "DeWalt", travelCost: 8, confidenceScore: 50, dealRating: "GOOD" },
  ];

  it("compares listings with tradeoffs", () => {
    const compared = compareListings(items);
    expect(compared).toHaveLength(2);
    expect(compared[0].tradeoffs.length).toBeGreaterThan(0);
    expect(compared.every((c) => c.estimatedTotalCost > 0)).toBe(true);
  });

  it("highlights tradeoffs without declaring winner", () => {
    const compared = compareListings(items);
    const insights = highlightTradeoffs(compared);
    expect(insights.some((i) => i.includes("tradeoffs") || i.includes("closest") || i.includes("price"))).toBe(true);
  });
});

describe("Travel calculations", () => {
  it("calculates round-trip travel cost", () => {
    const result = calculateTravelCost({ distanceMiles: 15 });
    expect(result.totalTravelCost).toBeGreaterThan(0);
    expect(result.isEstimate).toBe(true);
    expect(result.drivingMinutes).toBeGreaterThan(0);
  });

  it("determines if driving is worth it", () => {
    const worth = isWorthDriving(500, 20);
    expect(worth.worthIt).toBe(true);
    const notWorth = isWorthDriving(30, 50);
    expect(notWorth.worthIt).toBe(false);
  });
});

describe("Opportunity calculator", () => {
  it("calculates total cost with estimates labeled", () => {
    const result = calculateOpportunityCost({
      purchasePrice: 350,
      travelCost: 20,
      taxes: 30,
      fees: 10,
      repairs: 50,
      estimatedMarketValue: 649,
      isResale: true,
    });
    expect(result.estimatedTotalCost).toBe(460);
    expect(result.estimatedMargin).toBe(189);
    expect(result.labels.taxes).toBe("estimate");
    expect(result.labels.purchasePrice).toBe("confirmed");
  });
});

describe("Filtering", () => {
  const listings = [
    { id: "1", title: "DeWalt Saw", description: "", category: "TOOLS", price: 350, estimatedSavings: 299, distanceMiles: 12, condition: "GOOD", brand: "DeWalt", ageYears: 2, sellerType: "INDIVIDUAL", pickupShipping: "PICKUP_ONLY", negotiable: true, listingDate: new Date(), confidenceScore: 70, dealRating: "LEGENDARY", status: "ACTIVE" },
    { id: "2", title: "Ford Truck", description: "", category: "VEHICLES", price: 28000, estimatedSavings: 5000, distanceMiles: 50, condition: "FAIR", brand: "Ford", ageYears: 8, sellerType: "DEALER", pickupShipping: "BOTH", negotiable: false, listingDate: new Date(Date.now() - 30 * 86400000), confidenceScore: 40, dealRating: "GOOD", status: "ACTIVE" },
  ];

  it("filters by distance and savings", () => {
    const filtered = filterListings(listings, { maxDistance: 20, minSavings: 200 });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe("1");
  });

  it("filters by query", () => {
    const filtered = filterListings(listings, { query: "dewalt" });
    expect(filtered).toHaveLength(1);
  });

  it("sorts by savings descending", () => {
    const sorted = sortListings(listings, "savings");
    expect(sorted[0].estimatedSavings).toBeGreaterThanOrEqual(sorted[1].estimatedSavings);
  });
});

describe("Listing history", () => {
  it("summarizes price trend", () => {
    const summary = summarizePriceHistory([
      { eventType: "PRICE_CHANGED", field: "price", previousValue: "400", newValue: "350", createdAt: new Date() },
      { eventType: "PRICE_CHANGED", field: "price", previousValue: "450", newValue: "400", createdAt: new Date(Date.now() - 86400000) },
    ]);
    expect(summary.priceChanges).toBe(2);
    expect(summary.trend).toBe("down");
    expect(summary.lastPrice).toBe(350);
  });
});

describe("Status workflow", () => {
  it("allows valid status transitions", () => {
    expect(canTransitionStatus("WATCHING", "INTERESTED")).toBe(true);
    expect(canTransitionStatus("WATCHING", "PURCHASED")).toBe(false);
    expect(canTransitionStatus("OFFER_MADE", "PURCHASED")).toBe(true);
  });
});

describe("Duplicate detection", () => {
  it("normalizes titles for comparison", () => {
    expect(normalizeListingTitle("DeWalt Table Saw!!!")).toBe("dewalt table saw");
  });

  it("detects exact duplicate titles", () => {
    const result = detectDuplicate("dewalt table saw", [
      { id: "1", normalizedTitle: "dewalt table saw" },
    ]);
    expect(result.isDuplicate).toBe(true);
    expect(result.matchId).toBe("1");
  });
});

describe("Analytics", () => {
  it("aggregates purchase analytics", () => {
    const analytics = aggregateAnalytics([
      { purchasePrice: 350, estimatedSavings: 299, category: "TOOLS", brand: "DeWalt", distanceMiles: 12 },
      { purchasePrice: 750, estimatedSavings: 350, category: "OUTDOOR_EQUIPMENT", brand: "Honda", distanceMiles: 8 },
    ]);
    expect(analytics.totalPurchases).toBe(2);
    expect(analytics.averageSavings).toBeGreaterThan(0);
    expect(analytics.favoriteCategories[0].category).toBeTruthy();
  });
});

describe("Condition minimum", () => {
  it("checks condition meets minimum", () => {
    expect(conditionMeetsMinimum("GOOD", "FAIR")).toBe(true);
    expect(conditionMeetsMinimum("POOR", "GOOD")).toBe(false);
  });
});
