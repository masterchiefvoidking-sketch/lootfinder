import { describe, it, expect } from "vitest";
import { parseFilters, parseSort } from "./schema";
import { serializeFilters, dedupeKey } from "./serialize";
import { discoveryToCanonicalFilters, buildOpportunityWhere } from "./filters/opportunity";
import { SEARCH_CAPABILITIES } from "./capabilities";
import { emptyFilters, DEFAULT_SORT } from "./types";
import { FILTER_SCHEMA_VERSION } from "./version";

describe("canonical filter schema", () => {
  it("parses valid opportunity filters", () => {
    const filters = parseFilters(
      {
        version: FILTER_SCHEMA_VERSION,
        categories: ["GRANTS"],
        minimumLootScore: 70,
        verifiedOnly: true,
      },
      "OPPORTUNITY",
    );
    expect(filters.categories).toEqual(["GRANTS"]);
    expect(filters.minimumLootScore).toBe(70);
  });

  it("rejects unsupported filters for context", () => {
    expect(() =>
      parseFilters(
        { version: FILTER_SCHEMA_VERSION, tags: ["tools"] },
        "OPPORTUNITY",
      ),
    ).toThrow(/not supported/);
  });

  it("rejects unknown filter fields", () => {
    expect(() =>
      parseFilters(
        { version: FILTER_SCHEMA_VERSION, arbitrarySql: "DROP" },
        "OPPORTUNITY",
      ),
    ).toThrow();
  });

  it("validates sort by context", () => {
    expect(parseSort({ field: "USER_RANK", direction: "desc" }, "OPPORTUNITY").field).toBe(
      "USER_RANK",
    );
    expect(() => parseSort({ field: "PRICE", direction: "asc" }, "OPPORTUNITY")).toThrow();
  });
});

describe("filter serialization", () => {
  it("serializes deterministically", () => {
    const a = serializeFilters({
      version: FILTER_SCHEMA_VERSION,
      categories: ["GRANTS", "REBATES"],
      minimumValueMinor: 50000,
    });
    const b = serializeFilters({
      version: FILTER_SCHEMA_VERSION,
      minimumValueMinor: 50000,
      categories: ["GRANTS", "REBATES"],
    });
    expect(a).toBe(b);
  });

  it("detects duplicate normalized searches", () => {
    const filters = discoveryToCanonicalFilters({
      categories: ["GRANTS"],
      minValue: 1000,
      q: "contractor",
    });
    const keyA = dedupeKey({
      userId: "u1",
      profileId: "p1",
      context: "OPPORTUNITY",
      queryText: "contractor",
      filters,
      sort: DEFAULT_SORT,
    });
    const keyB = dedupeKey({
      userId: "u1",
      profileId: "p1",
      context: "OPPORTUNITY",
      queryText: " Contractor ",
      filters,
      sort: DEFAULT_SORT,
    });
    expect(keyA).toBe(keyB);
  });
});

describe("legacy filter migration parsing", () => {
  it("maps discovery filters to canonical v1", () => {
    const canonical = discoveryToCanonicalFilters({
      categories: ["GRANTS"],
      minValue: 500,
      verifiedSourceOnly: true,
      deadlineBefore: "2026-12-31",
    });
    expect(canonical.minimumValueMinor).toBe(50000);
    expect(canonical.verifiedOnly).toBe(true);
    expect(canonical.deadline?.to).toBe("2026-12-31");
  });

  it("builds safe opportunity where clause", () => {
    const where = buildOpportunityWhere(
      "user-1",
      {
        version: FILTER_SCHEMA_VERSION,
        categories: ["GRANTS"],
        minimumLootScore: 80,
      },
      "hvac rebate",
    );
    expect(where.AND).toBeDefined();
    const and = where.AND as object[];
    expect(and.some((c) => "userId" in c)).toBe(true);
  });
});

describe("context capabilities", () => {
  it("defines finite contexts", () => {
    expect(Object.keys(SEARCH_CAPABILITIES)).toEqual([
      "OPPORTUNITY",
      "DISCOVERY",
      "MARKETPLACE",
      "SOURCE",
      "PROJECT",
      "FUNDING",
      "RADAR",
    ]);
  });

  it("marketplace supports price sort", () => {
    expect(SEARCH_CAPABILITIES.MARKETPLACE.sorts).toContain("PRICE");
  });
});

describe("saved search performance", () => {
  it("serializes 1k filter sets quickly", () => {
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      serializeFilters({
        ...emptyFilters(),
        categories: ["GRANTS"],
        minimumValueMinor: i * 100,
      });
    }
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
