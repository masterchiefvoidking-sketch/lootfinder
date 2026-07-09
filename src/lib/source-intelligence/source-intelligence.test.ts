import { describe, it, expect } from "vitest";
import {
  calculateSourceMetrics,
  calculateIntelligenceScore,
  rankSources,
  calculateHealthScore,
  needsReview,
  buildHealthDashboard,
  calculateGrowthRate,
  recommendSources,
  buildComplianceInfo,
  isCollectionAllowed,
  inferComplianceStatus,
  defaultAllowedMethods,
  createHistoryEntry,
  reputationChangeEntry,
  inferReputationFromEvidence,
  findDuplicateSource,
  buildRelationshipTree,
  findLayeredOpportunities,
  inferRelationshipType,
  normalizeSourceUrl,
  type SourceForRanking,
} from "@/lib/source-intelligence";

const sampleOpportunities = () => [
  {
    estimatedValue: 5000,
    effortLevel: "MEDIUM",
    paperworkBurden: 5,
    scamRisk: 2,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    score: { totalScore: 80 },
    savedLoot: { status: "WON" },
    riskFlags: [],
  },
  {
    estimatedValue: 10000,
    effortLevel: "LOW",
    paperworkBurden: 3,
    scamRisk: 1,
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    score: { totalScore: 90 },
    savedLoot: { status: "INTERESTED" },
    riskFlags: [],
  },
  {
    estimatedValue: 500,
    effortLevel: "HIGH",
    paperworkBurden: 8,
    scamRisk: 8,
    createdAt: new Date(),
    score: { totalScore: 30 },
    savedLoot: { status: "ARCHIVED" },
    riskFlags: [{ type: "UPFRONT_FEE" }, { type: "FAKE_GRANT_LANGUAGE" }],
  },
];

describe("Source metrics", () => {
  it("calculates performance statistics", () => {
    const metrics = calculateSourceMetrics(sampleOpportunities(), [
      { outcome: "APPROVED", valueCaptured: 5000 },
    ]);
    expect(metrics.totalOpportunities).toBe(3);
    expect(metrics.averageLootScore).toBeGreaterThan(0);
    expect(metrics.highestValueFound).toBe(10000);
    expect(metrics.scamFlags).toBeGreaterThan(0);
    expect(metrics.intelligenceScore).toBeGreaterThan(0);
  });

  it("returns zeros for empty source", () => {
    const metrics = calculateSourceMetrics([]);
    expect(metrics.totalOpportunities).toBe(0);
    expect(metrics.intelligenceScore).toBe(0);
  });

  it("calculates intelligence score", () => {
    const score = calculateIntelligenceScore({
      averageLootScore: 80,
      winRate: 60,
      scamFlags: 0,
      totalOpportunities: 5,
      averageValue: 5000,
      avgDaysBetweenFinds: 7,
    });
    expect(score).toBeGreaterThan(50);
  });
});

describe("Source ranking", () => {
  const sources: SourceForRanking[] = [
    {
      id: "s1", name: "Grants.gov", url: "https://grants.gov", reputation: "OFFICIAL_GOVERNMENT",
      trustLevel: "VERIFIED", popularity: 10, isActive: true, complianceStatus: "COMPLIANT",
      primaryCategory: "FEDERAL", country: "United States", stateProvince: "", city: "",
      collectionMethod: "OFFICIAL_API",
      metrics: { intelligenceScore: 85, totalOpportunities: 10, averageLootScore: 80, winRate: 50,
        scamFlags: 0, approvedOpportunities: 5, rejectedOpportunities: 1, averageUserRating: 0,
        averageValue: 5000, highestValueFound: 50000, avgDaysBetweenFinds: 7, averagePaperwork: 5,
        averageEffort: 3, averageRoiEstimate: 100 },
    },
    {
      id: "s2", name: "Scam Site", url: null, reputation: "HIGH_RISK",
      trustLevel: "LOW", popularity: 0, isActive: true, complianceStatus: "BLOCKED",
      primaryCategory: null, country: "", stateProvince: "", city: "",
      collectionMethod: "SCRAPING",
      metrics: null,
    },
  ];

  it("ranks official government sources highest", () => {
    const ranked = rankSources(sources);
    expect(ranked[0].id).toBe("s1");
  });

  it("deprioritizes blocked sources", () => {
    const ranked = rankSources(sources);
    expect(ranked[ranked.length - 1].reputation).toBe("HIGH_RISK");
  });
});

describe("Health calculations", () => {
  const metrics = calculateSourceMetrics(sampleOpportunities());

  it("calculates health score", () => {
    const health = calculateHealthScore(metrics, "VERIFIED", "COMPLIANT", true);
    expect(health).toBeGreaterThan(0);
    expect(health).toBeLessThanOrEqual(100);
  });

  it("returns zero for blocked sources", () => {
    expect(calculateHealthScore(metrics, "BLOCKED", "BLOCKED", false)).toBe(0);
  });

  it("flags sources needing review", () => {
    expect(needsReview(metrics, "UNVERIFIED", "NEEDS_REVIEW", null)).toBe(true);
    expect(needsReview(metrics, "VERIFIED", "COMPLIANT", new Date())).toBe(false);
  });

  it("builds health dashboard sections", () => {
    const dashboard = buildHealthDashboard([
      { sourceId: "s1", sourceName: "A", healthScore: 80, productivityRank: 1, trustScore: 90,
        growthRate: 20, needsReview: false, intelligenceScore: 85, totalOpportunities: 10,
        averageValue: 5000, winRate: 60 },
      { sourceId: "s2", sourceName: "B", healthScore: 40, productivityRank: 2, trustScore: 30,
        growthRate: -10, needsReview: true, intelligenceScore: 30, totalOpportunities: 2,
        averageValue: 200, winRate: 10 },
    ]);
    expect(dashboard.mostProductive[0].sourceName).toBe("A");
    expect(dashboard.needsReview.length).toBe(1);
  });

  it("calculates growth rate", () => {
    expect(calculateGrowthRate(10, 5)).toBe(100);
    expect(calculateGrowthRate(0, 0)).toBe(0);
  });
});

describe("Recommendations", () => {
  const sources: SourceForRanking[] = [
    {
      id: "s1", name: "Texas Grants", url: null, reputation: "OFFICIAL_GOVERNMENT",
      trustLevel: "VERIFIED", popularity: 5, isActive: true, complianceStatus: "COMPLIANT",
      primaryCategory: "STATE", country: "United States", stateProvince: "Texas", city: "",
      collectionMethod: "OFFICIAL_API",
      metrics: { intelligenceScore: 80, totalOpportunities: 8, averageLootScore: 75, winRate: 55,
        scamFlags: 0, approvedOpportunities: 4, rejectedOpportunities: 1, averageUserRating: 0,
        averageValue: 8000, highestValueFound: 25000, avgDaysBetweenFinds: 5, averagePaperwork: 4,
        averageEffort: 2, averageRoiEstimate: 150 },
    },
  ];

  it("recommends sources matching user location", () => {
    const recs = recommendSources(sources, { location: "Austin, Texas" }, 5);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].factors.some((f) => f.includes("state") || f.includes("Texas"))).toBe(true);
  });

  it("includes explanation for every recommendation", () => {
    const recs = recommendSources(sources, { location: "Texas" }, 5);
    for (const r of recs) {
      expect(r.explanation.length).toBeGreaterThan(0);
      expect(r.factors.length).toBeGreaterThan(0);
    }
  });
});

describe("Compliance", () => {
  it("builds compliance info", () => {
    const info = buildComplianceInfo({
      termsOfUse: "Use API only",
      termsRules: "",
      allowedMethods: '["OFFICIAL_API"]',
      frequencyLimit: "Daily",
      manualReviewRequired: true,
      complianceStatus: "COMPLIANT",
      collectionMethod: "OFFICIAL_API",
    });
    expect(info.allowedMethods).toContain("OFFICIAL_API");
  });

  it("blocks scraping", () => {
    const info = buildComplianceInfo({
      termsOfUse: "", termsRules: "", allowedMethods: "[]",
      frequencyLimit: "", manualReviewRequired: true,
      complianceStatus: "BLOCKED", collectionMethod: "SCRAPING",
    });
    const result = isCollectionAllowed(info, "SCRAPING");
    expect(result.allowed).toBe(false);
  });

  it("allows permitted methods", () => {
    const info = buildComplianceInfo({
      termsOfUse: "", termsRules: "", allowedMethods: '["RSS_FEED"]',
      frequencyLimit: "", manualReviewRequired: false,
      complianceStatus: "COMPLIANT", collectionMethod: "RSS_FEED",
    });
    expect(isCollectionAllowed(info, "RSS_FEED").allowed).toBe(true);
  });

  it("infers compliance status", () => {
    expect(inferComplianceStatus("SCRAPING", "HIGH_RISK")).toBe("BLOCKED");
    expect(inferComplianceStatus("OFFICIAL_API", "OFFICIAL_GOVERNMENT")).toBe("COMPLIANT");
  });

  it("defaults allowed methods from collection method", () => {
    expect(defaultAllowedMethods("RSS_FEED")).toEqual(["RSS_FEED"]);
    expect(defaultAllowedMethods("SCRAPING")).toEqual([]);
  });
});

describe("Historical tracking", () => {
  it("creates history entries", () => {
    const entry = createHistoryEntry("TRUST_CHANGED", "trustLevel", "MEDIUM", "VERIFIED");
    expect(entry.eventType).toBe("TRUST_CHANGED");
    expect(entry.explanation).toContain("trustLevel");
  });

  it("creates reputation change entries", () => {
    const entry = reputationChangeEntry("UNVERIFIED", "VERIFIED", "Manual verification");
    expect(entry.eventType).toBe("REPUTATION_CHANGED");
    expect(entry.explanation).toContain("Manual verification");
  });

  it("infers reputation from evidence", () => {
    expect(
      inferReputationFromEvidence(
        { scamFlags: 3, winRate: 10, averageLootScore: 30, totalOpportunities: 5 },
        "UNVERIFIED", false, false
      )
    ).toBe("HIGH_RISK");
    expect(
      inferReputationFromEvidence(
        { scamFlags: 0, winRate: 70, averageLootScore: 80, totalOpportunities: 5 },
        "UNVERIFIED", true, true
      )
    ).toBe("OFFICIAL_GOVERNMENT");
  });
});

describe("Duplicate detection", () => {
  const candidates = [
    { id: "s1", name: "Grants.gov", url: "https://www.grants.gov" },
    { id: "s2", name: "SBA Loans", url: "https://www.sba.gov" },
  ];

  it("detects exact name duplicates", () => {
    const dupe = findDuplicateSource(candidates, { name: "Grants.gov" });
    expect(dupe?.id).toBe("s1");
    expect(dupe?.reason).toContain("name");
  });

  it("detects URL duplicates", () => {
    const dupe = findDuplicateSource(candidates, { name: "Different", url: "https://www.grants.gov/page" });
    expect(dupe?.id).toBe("s1");
  });

  it("returns null for unique sources", () => {
    expect(findDuplicateSource(candidates, { name: "Brand New Source", url: "https://new.example.com" })).toBeNull();
  });

  it("normalizes URLs to hostname", () => {
    expect(normalizeSourceUrl("https://WWW.Example.COM/path/")).toBe("example.com");
  });
});

describe("Relationship mapping", () => {
  const relationships = [
    { parentId: "fed", childId: "state", parentName: "Federal", childName: "State", relationType: "FEDERAL_TO_STATE" as const },
    { parentId: "state", childId: "county", parentName: "State", childName: "County", relationType: "STATE_TO_COUNTY" as const },
  ];

  it("builds relationship tree", () => {
    const tree = buildRelationshipTree("fed", "Federal", relationships);
    expect(tree.children?.length).toBeGreaterThan(0);
  });

  it("finds layered sources", () => {
    const layered = findLayeredOpportunities("fed", relationships.map((r) => ({
      parentId: r.parentId, childId: r.childId, relationType: r.relationType,
    })));
    expect(layered).toContain("state");
    expect(layered).toContain("county");
  });

  it("infers relationship types", () => {
    expect(inferRelationshipType("FEDERAL", "STATE")).toBe("FEDERAL_TO_STATE");
    expect(inferRelationshipType("UTILITY", "MANUFACTURER")).toBe("UTILITY_TO_MANUFACTURER");
  });
});

describe("Review workflow", () => {
  it("history entries are never overwritten - append only design", () => {
    const e1 = createHistoryEntry("ADDED", "source", "", "New Source");
    const e2 = createHistoryEntry("PERFORMANCE_UPDATED", "metrics", "50", "75");
    expect(e1.eventType).not.toBe(e2.eventType);
    expect(e1.newValue).toBe("New Source");
  });
});
