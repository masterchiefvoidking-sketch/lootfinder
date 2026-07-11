import { describe, it, expect } from "vitest";
import {
  VERIFICATION_TRUTH_VERSION,
  buildVerificationSummary,
  calculateVerificationConfidence,
  calculateFreshness,
  detectConflictsFromFieldValues,
  filterLiveEvidence,
  isSyntheticEvidence,
  projectDbEvidence,
  sourceTrustFromInput,
  badgeToStatus,
} from "./index";

describe("canonical verification engine", () => {
  it("excludes synthetic evidence from live confidence", () => {
    const synthetic = projectDbEvidence(
      {
        id: "syn-1",
        opportunityId: "opp-1",
        sourceId: null,
        title: "Demo",
        claimType: "THIRD_PARTY",
        field: "estimatedValue",
        value: "$50,000",
        sourceUrl: null,
        sourceName: "Demo",
        isPrimary: false,
        confidence: 90,
        isSynthetic: true,
        independenceGroup: "demo",
        capturedAt: new Date(),
        notes: "__SYNTHETIC_DEMO__",
      },
      false,
    );
    const live = projectDbEvidence(
      {
        id: "live-1",
        opportunityId: "opp-1",
        sourceId: "src-1",
        title: "Official",
        claimType: "CONFIRMED_FACT",
        field: "deadline",
        value: "2026-12-31",
        sourceUrl: "https://example.gov",
        sourceName: "Gov",
        isPrimary: true,
        confidence: 85,
        isSynthetic: false,
        independenceGroup: "src-1",
        capturedAt: new Date(),
        notes: "",
      },
      true,
    );
    expect(isSyntheticEvidence(synthetic)).toBe(true);
    expect(filterLiveEvidence([synthetic, live])).toHaveLength(1);

    const confidence = calculateVerificationConfidence({
      evidence: [synthetic, live],
      sourceTrustScore: 80,
      completeness: 70,
      freshness: calculateFreshness({ lastVerifiedAt: new Date() }),
      conflictCount: 0,
      criticalConflictCount: 0,
    });
    expect(confidence.warnings.some((w) => w.includes("Synthetic"))).toBe(true);
    expect(confidence.version).toBe(VERIFICATION_TRUTH_VERSION);
  });

  it("detects conflicting deadlines", () => {
    const conflicts = detectConflictsFromFieldValues([
      {
        field: "deadline",
        label: "Deadline",
        values: [
          { sourceName: "Official", value: "2026-06-01" },
          { sourceName: "Blog", value: "2026-09-01" },
        ],
      },
    ]);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]!.severity).toBe("CRITICAL");
  });

  it("maps badge to canonical status with conflicts", () => {
    expect(badgeToStatus("OFFICIAL_SOURCE_VERIFIED", true, false)).toBe("CONFLICTED");
    expect(badgeToStatus("OFFICIAL_SOURCE_VERIFIED", false, true)).toBe("STALE");
  });

  it("calculates claim-specific freshness", () => {
    const stale = calculateFreshness({
      claimType: "DEADLINE",
      lastVerifiedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    });
    expect(["STALE", "EXPIRED", "AGING"]).toContain(stale.status);
  });

  it("builds verification summary with version", () => {
    const summary = buildVerificationSummary({
      opportunityId: "opp-1",
      opportunity: {
        title: "Grant",
        summary: "Test grant program",
        estimatedValue: 10000,
        eligibility: "Small business in Texas",
        deadline: new Date("2026-12-31"),
        sourceUrl: "https://example.gov",
        isOfficialSource: true,
        hasVerifiedOrg: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        source: {
          id: "src-1",
          name: "SBA",
          type: "GOVERNMENT",
          isVerified: true,
          trustLevel: "VERIFIED",
          updateFrequency: "WEEKLY",
          url: "https://example.gov",
        },
      },
      evidenceRecords: [],
      conflicts: [],
      sourceTrustScore: 85,
    });
    expect(summary.version).toBe(VERIFICATION_TRUTH_VERSION);
    expect(summary.confidence.score).toBeGreaterThan(0);
  });

  it("computes source trust from adapter input", () => {
    const score = sourceTrustFromInput({
      sourceId: "s1",
      isOfficial: true,
      isVerified: true,
      trustLevel: "VERIFIED",
      updateFrequency: "WEEKLY",
      hasUrl: true,
      opportunityCount: 5,
      brokenLinkRate: 0,
    });
    expect(score).toBeGreaterThan(70);
  });
});

describe("verification performance", () => {
  it("builds 1000 summaries within acceptable time", () => {
    const base = {
      opportunityId: "opp",
      opportunity: {
        title: "Grant",
        summary: "Summary",
        estimatedValue: 5000,
        eligibility: "Eligible",
        deadline: new Date(),
        sourceUrl: "https://x.gov",
        isOfficialSource: true,
        hasVerifiedOrg: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      evidenceRecords: [] as never[],
      conflicts: [] as never[],
    };
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      buildVerificationSummary({ ...base, opportunityId: `opp-${i}` });
    }
    expect(performance.now() - start).toBeLessThan(5000);
  });
});
