import { describe, it, expect } from "vitest";
import {
  parseNaturalLanguageQuery,
  matchesParsedQuery,
  getPopularSuggestions,
} from "./query-parser";
import { expandSemanticQuery, semanticMatchScore } from "./semantic";
import { applyDiscoveryFilters, parseDiscoveryFilters } from "./filters";
import { rankOpportunity, paginateResults, sortByRankScore } from "./ranking";
import { CURATED_COLLECTIONS, getCollectionBySlug } from "./collections";
import { generateFeedSections } from "./feed";
import { computeAnalytics } from "./analytics";
import {
  getRecentQueries,
  calculateSearchSuccessRate,
  formatHistoryForExport,
} from "./history";
import { buildComparisonTable } from "./comparison";
import type { FilterableOpportunity } from "./filters";

const sampleOpp = (overrides: Partial<FilterableOpportunity> = {}): FilterableOpportunity => ({
  id: "opp-1",
  title: "Commercial Vehicle Incentive Program",
  summary: "Fleet financing and truck rebates for contractors",
  category: "VEHICLES_TRAILERS",
  eligibility: "Small business owners",
  locationLimits: "Nationwide United States",
  estimatedValue: 15000,
  effortLevel: "MEDIUM",
  estimatedTimeMinutes: 60,
  riskLevel: "LOW",
  contractBurden: 2,
  repeatability: 3,
  deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  createdAt: new Date(),
  updatedAt: new Date(),
  isOfficialSource: true,
  hasVerifiedOrg: true,
  sourceTrustLevel: "VERIFIED",
  lootScore: 85,
  matchScore: 72,
  ...overrides,
});

describe("Natural language query parsing", () => {
  it("parses keywords and phrases", () => {
    const parsed = parseNaturalLanguageQuery('"dump trailer" rebates NH');
    expect(parsed.phrases).toContain("dump trailer");
    expect(parsed.mustInclude).toContain("rebates");
    expect(parsed.mustInclude).toContain("nh");
  });

  it("handles NOT exclusions", () => {
    const parsed = parseNaturalLanguageQuery("grants NOT scam");
    expect(parsed.mustExclude).toContain("scam");
  });

  it("matches haystack against parsed query", () => {
    const parsed = parseNaturalLanguageQuery("HVAC rebate");
    expect(matchesParsedQuery("Energy HVAC rebate program", parsed)).toBe(true);
    expect(matchesParsedQuery("Vehicle loan program", parsed)).toBe(false);
  });

  it("provides popular suggestions", () => {
    const suggestions = getPopularSuggestions();
    expect(suggestions.length).toBeGreaterThan(3);
    expect(suggestions[0].text).toContain("grants");
  });
});

describe("Semantic search", () => {
  it("expands work truck queries", () => {
    const expansion = expandSemanticQuery("help buying a work truck");
    expect(expansion.expandedTerms.length).toBeGreaterThan(0);
    expect(expansion.matchedCategories).toContain("VEHICLES_TRAILERS");
    expect(expansion.explanation).toContain("Expanded");
  });

  it("scores semantic matches", () => {
    const expansion = expandSemanticQuery("work truck");
    const score = semanticMatchScore("Commercial vehicle fleet financing rebate", expansion);
    expect(score).toBeGreaterThan(0);
  });

  it("filters by semantic meaning", () => {
    const items = [
      sampleOpp(),
      sampleOpp({ id: "opp-2", title: "Restaurant Grant", summary: "Food service funding", category: "GRANTS" }),
    ];
    const filtered = applyDiscoveryFilters(items, { q: "work truck" });
    expect(filtered.some((i) => i.id === "opp-1")).toBe(true);
  });
});

describe("Filtering", () => {
  it("parses URL search params", () => {
    const filters = parseDiscoveryFilters({ q: "rebates", minValue: "500", legendaryOnly: "true" });
    expect(filters.q).toBe("rebates");
    expect(filters.minValue).toBe(500);
    expect(filters.legendaryOnly).toBe(true);
  });

  it("filters by category and value", () => {
    const items = [
      sampleOpp(),
      sampleOpp({ id: "opp-2", category: "GRANTS", estimatedValue: 100 }),
    ];
    const filtered = applyDiscoveryFilters(items, { categories: ["VEHICLES_TRAILERS"], minValue: 1000 });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe("opp-1");
  });

  it("filters legendary only", () => {
    const items = [
      sampleOpp({ lootScore: 95 }),
      sampleOpp({ id: "opp-2", lootScore: 60 }),
    ];
    const filtered = applyDiscoveryFilters(items, { legendaryOnly: true });
    expect(filtered).toHaveLength(1);
  });
});

describe("Ranking", () => {
  it("produces explainable ranking factors", () => {
    const result = rankOpportunity({
      id: "opp-1",
      title: "Grant Program",
      category: "GRANTS",
      estimatedValue: 50000,
      effortLevel: "LOW",
      estimatedTimeMinutes: 30,
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
      updatedAt: new Date(),
      lootScore: 92,
      matchScore: 88,
      sourceTrustLevel: "VERIFIED",
    });
    expect(result.factors.length).toBeGreaterThan(4);
    expect(result.totalRankScore).toBeGreaterThan(0);
    expect(result.summary).toBeTruthy();
    expect(result.factors.every((f) => f.explanation)).toBe(true);
  });

  it("sorts by rank score", () => {
    const items = [
      { ranking: rankOpportunity({ id: "a", title: "A", category: "GRANTS", estimatedValue: 1000, effortLevel: "LOW", estimatedTimeMinutes: 10, deadline: null, createdAt: new Date(), updatedAt: new Date(), lootScore: 50, matchScore: 50 }) },
      { ranking: rankOpportunity({ id: "b", title: "B", category: "GRANTS", estimatedValue: 50000, effortLevel: "LOW", estimatedTimeMinutes: 10, deadline: null, createdAt: new Date(), updatedAt: new Date(), lootScore: 95, matchScore: 90 }) },
    ];
    const sorted = sortByRankScore(items);
    expect(sorted[0].ranking.opportunityId).toBe("b");
  });
});

describe("Pagination", () => {
  it("paginates results correctly", () => {
    const items = Array.from({ length: 50 }, (_, i) => ({ id: String(i) }));
    const page1 = paginateResults(items, 1, 24);
    expect(page1.items).toHaveLength(24);
    expect(page1.totalPages).toBe(3);
    const page3 = paginateResults(items, 3, 24);
    expect(page3.items).toHaveLength(2);
  });

  it("caps page size at 100", () => {
    const items = Array.from({ length: 200 }, (_, i) => ({ id: String(i) }));
    const result = paginateResults(items, 1, 500);
    expect(result.pageSize).toBe(100);
  });
});

describe("Collections", () => {
  it("defines curated collections", () => {
    expect(CURATED_COLLECTIONS.length).toBeGreaterThan(15);
    expect(getCollectionBySlug("construction")).toBeDefined();
    expect(getCollectionBySlug("veterans")?.filter.q).toContain("veteran");
  });
});

describe("Feed generation", () => {
  it("generates personalized feed sections", () => {
    const items = [
      sampleOpp({ lootScore: 95, createdAt: new Date() }),
      sampleOpp({ id: "opp-2", lootScore: 70, matchScore: 85 }),
      sampleOpp({ id: "opp-3", lootScore: 92, deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) }),
    ];
    const feeds = generateFeedSections(items, ["VEHICLES_TRAILERS"], new Set());
    expect(feeds.length).toBeGreaterThan(0);
    expect(feeds.some((f) => f.feedType === "LEGENDARY_LOOT")).toBe(true);
  });
});

describe("Search history", () => {
  it("extracts recent queries", () => {
    const recent = getRecentQueries([
      { id: "1", query: "HVAC rebates", filters: {}, resultCount: 5, action: "SEARCHED", createdAt: new Date() },
      { id: "2", query: "HVAC rebates", filters: {}, resultCount: 3, action: "SEARCHED", createdAt: new Date() },
      { id: "3", query: "grants", filters: {}, resultCount: 10, action: "SEARCHED", createdAt: new Date() },
    ]);
    expect(recent).toEqual(["HVAC rebates", "grants"]);
  });

  it("calculates search success rate", () => {
    const rate = calculateSearchSuccessRate([
      { id: "1", query: "a", filters: {}, resultCount: 5, action: "SEARCHED", createdAt: new Date() },
      { id: "2", query: "a", filters: {}, resultCount: 0, action: "SAVED", createdAt: new Date() },
      { id: "3", query: "b", filters: {}, resultCount: 0, action: "SEARCHED", createdAt: new Date() },
      { id: "4", query: "b", filters: {}, resultCount: 0, action: "APPLIED", createdAt: new Date() },
    ]);
    expect(rate).toBe(100);
  });

  it("exports history as CSV", () => {
    const csv = formatHistoryForExport([
      { id: "1", query: "test", filters: {}, resultCount: 3, action: "SEARCHED", createdAt: new Date("2026-01-01") },
    ]);
    expect(csv).toContain("LootFinder Search History Export");
    expect(csv).toContain("test");
  });
});

describe("Analytics", () => {
  it("computes search analytics", () => {
    const analytics = computeAnalytics([
      { query: "grants", filters: { categories: ["GRANTS"] }, resultCount: 10, category: "GRANTS", timestamp: new Date() },
      { query: "grants", filters: {}, resultCount: 0, clicked: true, timestamp: new Date() },
      { query: "rebates", filters: {}, resultCount: 5, abandoned: true, timestamp: new Date() },
    ]);
    expect(analytics.totalSearches).toBeGreaterThan(0);
    expect(analytics.topQueries.some((q) => q.query === "grants")).toBe(true);
  });
});

describe("Comparison workspace", () => {
  it("builds side-by-side comparison", () => {
    const { dimensions, summary } = buildComparisonTable([
      {
        id: "a",
        title: "Grant A",
        estimatedValue: 50000,
        estimatedTimeMinutes: 120,
        effortLevel: "MEDIUM",
        riskLevel: "LOW",
        deadline: null,
        lootScore: 90,
        matchScore: 85,
        requiredDocuments: ["W-9"],
        eligibility: "Small business",
        projectCompatible: true,
        fundingStackCompatible: false,
      },
      {
        id: "b",
        title: "Rebate B",
        estimatedValue: 5000,
        estimatedTimeMinutes: 15,
        effortLevel: "MINIMAL",
        riskLevel: "LOW",
        deadline: null,
        lootScore: 75,
        matchScore: 60,
        requiredDocuments: [],
        eligibility: "Homeowner",
        roiEstimate: 200,
      },
    ]);
    expect(dimensions.length).toBeGreaterThan(5);
    expect(summary).toContain("Comparing 2");
    expect(dimensions.find((d) => d.dimension === "Estimated Value")?.winner).toBe("a");
  });
});
