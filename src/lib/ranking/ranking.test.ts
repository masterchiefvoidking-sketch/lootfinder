import { describe, it, expect } from "vitest";
import { rankForUser } from "./engine";
import { calculateUrgency } from "./urgency";
import { validateContextWeights } from "./config";
import { RANKING_VERSION } from "./version";
import type { RankableOpportunityInput } from "./types";

const now = new Date("2026-07-11T12:00:00Z");

function baseOpp(overrides: Partial<RankableOpportunityInput> = {}): RankableOpportunityInput {
  return {
    id: overrides.id ?? "opp-1",
    title: overrides.title ?? "Test Opportunity",
    category: "GRANTS",
    estimatedValue: 10000,
    effortLevel: "LOW",
    deadline: new Date("2026-07-20"),
    createdAt: new Date("2026-07-01"),
    updatedAt: new Date("2026-07-10"),
    lootScore: 80,
    matchScore: 75,
    ...overrides,
  };
}

describe("canonical ranking engine", () => {
  it("validates context weights sum to 1", () => {
    expect(validateContextWeights()).toEqual([]);
  });

  it("includes ranking version", () => {
    const [r] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp()],
      options: { context: "DISCOVERY", now },
    });
    expect(r!.version).toBe(RANKING_VERSION);
  });

  it("ranks high-value verified grant with strong match highly", () => {
    const [r] = rankForUser({
      userId: "u1",
      opportunities: [
        baseOpp({
          lootScore: 92,
          matchScore: 90,
          confidenceScore: 88,
          sourceTrustLevel: "VERIFIED",
        }),
      ],
      options: { context: "DISCOVERY", now },
    });
    expect(r!.rankScore).toBeGreaterThanOrEqual(75);
    expect(r!.rankBand).not.toBe("SUPPRESSED");
  });

  it("suppresses confirmed ineligible opportunities", () => {
    const [r] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ lootScore: 95, confirmedIneligible: true })],
      options: { context: "DISCOVERY", now },
    });
    expect(r!.suppressed).toBe(true);
    expect(r!.rankBand).toBe("SUPPRESSED");
  });

  it("suppresses expired opportunities in discovery", () => {
    const [r] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ deadline: new Date("2026-06-01") })],
      options: { context: "DISCOVERY", now },
    });
    expect(r!.suppressed).toBe(true);
  });

  it("applies search query relevance in SEARCH context", () => {
    const [withQuery] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ title: "SBA Microloan Grant" })],
      options: { context: "SEARCH", query: "SBA Microloan", now },
    });
    const [withoutQuery] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ title: "SBA Microloan Grant" })],
      options: { context: "DISCOVERY", now },
    });
    expect(withQuery!.rankScore).toBeGreaterThanOrEqual(withoutQuery!.rankScore);
  });

  it("tie-breaks deterministically by opportunity id", () => {
    const a = baseOpp({ id: "aaa", lootScore: 70, matchScore: 70 });
    const b = baseOpp({ id: "bbb", lootScore: 70, matchScore: 70 });
    const first = rankForUser({ userId: "u1", opportunities: [a, b], options: { context: "DISCOVERY", now } });
    const second = rankForUser({ userId: "u1", opportunities: [b, a], options: { context: "DISCOVERY", now } });
    expect(first.map((r) => r.opportunityId)).toEqual(second.map((r) => r.opportunityId));
  });

  it("calculates urgency states", () => {
    expect(calculateUrgency(null, now).state).toBe("NO_DEADLINE");
    expect(calculateUrgency(new Date("2026-07-11T12:00:00Z"), now).state).toBe("TODAY");
    expect(calculateUrgency(new Date("2026-06-01"), now).state).toBe("PASSED");
  });
});

describe("ranking scenarios", () => {
  it("low-value urgent rebate ranks above unrelated excellent opportunity in dashboard", () => {
    const urgent = baseOpp({
      id: "urgent",
      estimatedValue: 500,
      lootScore: 55,
      matchScore: 70,
      deadline: new Date("2026-07-12"),
    });
    const excellent = baseOpp({
      id: "excellent",
      estimatedValue: 50000,
      lootScore: 92,
      matchScore: 40,
      deadline: null,
      projectRelevance: 20,
    });
    const ranked = rankForUser({
      userId: "u1",
      opportunities: [excellent, urgent],
      options: { context: "DASHBOARD", now },
    });
    const urgentRank = ranked.find((r) => r.opportunityId === "urgent")!;
    const excellentRank = ranked.find((r) => r.opportunityId === "excellent")!;
    expect(urgentRank.factors.urgency.normalized).toBeGreaterThan(
      excellentRank.factors.urgency.normalized,
    );
  });

  it("project-linked medium opportunity can outrank unrelated excellent opportunity", () => {
    const linked = baseOpp({
      id: "linked",
      lootScore: 65,
      matchScore: 70,
      projectRelevance: 90,
    });
    const unrelated = baseOpp({
      id: "unrelated",
      lootScore: 88,
      matchScore: 50,
      projectRelevance: 15,
    });
    const ranked = rankForUser({
      userId: "u1",
      opportunities: [unrelated, linked],
      options: { context: "PROJECT", now },
    });
    expect(ranked[0]!.opportunityId).toBe("linked");
  });

  it("stale verification reduces rank", () => {
    const [fresh] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ confidenceScore: 90 })],
      options: { context: "DISCOVERY", now },
    });
    const [stale] = rankForUser({
      userId: "u1",
      opportunities: [
        baseOpp({
          confidenceScore: 90,
          verificationFreshness: 20,
          conflictCount: 2,
        }),
      ],
      options: { context: "DISCOVERY", now },
    });
    expect(fresh!.rankScore).toBeGreaterThan(stale!.rankScore);
  });

  it("blocked source is suppressed", () => {
    const [r] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ isExcludedSource: true })],
      options: { context: "DISCOVERY", now },
    });
    expect(r!.suppressed).toBe(true);
  });

  it("synthetic demo evidence is suppressed", () => {
    const [r] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ isSyntheticDemo: true })],
      options: { context: "DISCOVERY", now },
    });
    expect(r!.suppressed).toBe(true);
  });

  it("radar material change boosts rank", () => {
    const [withRadar] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ radarChangeSeverity: "CRITICAL" })],
      options: { context: "RADAR", now },
    });
    const [without] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp()],
      options: { context: "RADAR", now },
    });
    expect(withRadar!.rankScore).toBeGreaterThan(without!.rankScore);
  });

  it("search high query relevance with weak fit still ranks in search context", () => {
    const [r] = rankForUser({
      userId: "u1",
      opportunities: [
        baseOpp({
          title: "SBA Disaster Recovery Grant",
          matchScore: 25,
        }),
      ],
      options: { context: "SEARCH", query: "SBA Disaster Recovery", now },
    });
    expect(r!.factors.queryRelevance?.normalized).toBeGreaterThan(50);
    expect(r!.factors.profileMatch.normalized).toBeLessThan(50);
  });

  it("missing profile data is reported", () => {
    const [r] = rankForUser({
      userId: "u1",
      opportunities: [baseOpp({ matchScore: 0 })],
      options: { context: "DISCOVERY", now },
    });
    expect(r!.missingInputs).toContain("Profile match not computed");
  });
});

describe("ranking performance", () => {
  it("ranks 10,000 opportunities within acceptable time", () => {
    const opps = Array.from({ length: 10_000 }, (_, i) =>
      baseOpp({
        id: `perf-${i}`,
        lootScore: 40 + (i % 60),
        matchScore: 30 + (i % 70),
        updatedAt: new Date(now.getTime() - i * 60_000),
      }),
    );
    const start = performance.now();
    const ranked = rankForUser({
      userId: "perf-user",
      opportunities: opps,
      options: { context: "DISCOVERY", now },
    });
    const elapsed = performance.now() - start;
    expect(ranked.length).toBe(10_000);
    expect(elapsed).toBeLessThan(5000);
  });
});
