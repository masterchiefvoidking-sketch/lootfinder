import { describe, it, expect } from "vitest";
import {
  determineBadgeStatus,
  buildEvidenceFromOpportunity,
  overallConfidence,
  detectConflicts,
  detectAllConflicts,
  formatConflictSummary,
  calculateStaleness,
  buildFreshnessData,
  freshnessLabel,
  calculateSourceConfidence,
  opportunityConfidence,
  identifyMissingInfo,
  calculateCompleteness,
  calculateOpportunityHealth,
  healthLabel,
  formatAuditEntry,
  EVENT_TYPE_LABELS,
  buildTimelineFromDiffs,
  mergeTimeline,
  BADGE_LABELS,
  CLAIM_TYPE_LABELS,
} from "./index";

describe("Verification Workflows", () => {
  it("assigns official source verified badge", () => {
    const badge = determineBadgeStatus({
      isOfficialSource: true,
      hasVerifiedOrg: true,
      sourceCount: 1,
      evidenceCount: 5,
      confidenceScore: 85,
      daysSinceVerified: 3,
      hasConflicts: false,
      completenessScore: 80,
      isArchived: false,
    });
    expect(badge).toBe("OFFICIAL_SOURCE_VERIFIED");
    expect(BADGE_LABELS[badge]).toBe("Official Source Verified");
  });

  it("assigns unable to verify when no evidence", () => {
    const badge = determineBadgeStatus({
      isOfficialSource: false,
      hasVerifiedOrg: false,
      sourceCount: 0,
      evidenceCount: 0,
      confidenceScore: 10,
      daysSinceVerified: null,
      hasConflicts: false,
      completenessScore: 0,
      isArchived: false,
    });
    expect(badge).toBe("UNABLE_TO_VERIFY");
  });

  it("assigns archived status", () => {
    const badge = determineBadgeStatus({
      isOfficialSource: true,
      hasVerifiedOrg: true,
      sourceCount: 2,
      evidenceCount: 5,
      confidenceScore: 90,
      daysSinceVerified: 1,
      hasConflicts: false,
      completenessScore: 90,
      isArchived: true,
    });
    expect(badge).toBe("ARCHIVED_INFORMATION");
  });

  it("builds evidence distinguishing facts from estimates", () => {
    const evidence = buildEvidenceFromOpportunity({
      title: "SBA Grant",
      summary: "Apply online",
      estimatedValue: 25000,
      eligibility: "Small businesses",
      deadline: new Date("2026-08-01"),
      sourceUrl: "https://sba.gov",
      isOfficialSource: true,
      source: { name: "SBA.gov", isVerified: true, url: "https://sba.gov" },
    });
    const valueItem = evidence.find((e) => e.field === "estimatedValue");
    expect(valueItem?.claimType).toBe("ESTIMATED_VALUE");
    expect(CLAIM_TYPE_LABELS[valueItem!.claimType]).toBe("Estimated value");
    const titleItem = evidence.find((e) => e.field === "title");
    expect(titleItem?.claimType).toBe("CONFIRMED_FACT");
  });

  it("calculates overall confidence from primary evidence", () => {
    const evidence = buildEvidenceFromOpportunity({
      title: "Test",
      summary: "Summary",
      estimatedValue: 1000,
      eligibility: "All",
      isOfficialSource: false,
    });
    const conf = overallConfidence(evidence);
    expect(conf).toBeGreaterThan(0);
    expect(conf).toBeLessThanOrEqual(100);
  });
});

describe("Conflict Detection", () => {
  it("detects conflicting funding amounts", () => {
    const conflict = detectConflicts("estimatedValue", "Funding Amount", [
      { sourceName: "Source A", value: "$10,000", confidence: 70 },
      { sourceName: "Source B", value: "$15,000", confidence: 50 },
    ]);
    expect(conflict).not.toBeNull();
    expect(conflict!.sourceAValue).toBe("$10,000");
    expect(conflict!.sourceBValue).toBe("$15,000");
    expect(conflict!.recommendation).toContain("Verify");
  });

  it("ignores matching values", () => {
    const conflict = detectConflicts("deadline", "Deadline", [
      { sourceName: "A", value: "2026-01-01", confidence: 80 },
      { sourceName: "B", value: "2026-01-01", confidence: 60 },
    ]);
    expect(conflict).toBeNull();
  });

  it("detects all conflicts across fields", () => {
    const conflicts = detectAllConflicts([
      {
        field: "estimatedValue",
        label: "Funding",
        values: [
          { sourceName: "A", value: "10000", confidence: 70 },
          { sourceName: "B", value: "15000", confidence: 50 },
        ],
      },
    ]);
    expect(conflicts).toHaveLength(1);
    expect(formatConflictSummary(conflicts[0]!)).toContain("Funding");
  });
});

describe("Freshness Calculations", () => {
  it("marks stale data when verification is old", () => {
    const old = new Date(Date.now() - 200 * 24 * 60 * 60 * 1000);
    const { stalenessScore, isStale } = calculateStaleness(old, old, 30);
    expect(stalenessScore).toBeGreaterThan(70);
    expect(isStale).toBe(true);
  });

  it("marks fresh data when recently verified", () => {
    const recent = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const { stalenessScore, isStale } = calculateStaleness(recent, recent, 30);
    expect(stalenessScore).toBeLessThan(50);
    expect(isStale).toBe(false);
  });

  it("builds freshness data with labels", () => {
    const data = buildFreshnessData({
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-06-01"),
      lastVerified: new Date("2026-06-01"),
      expectedUpdateFreq: "monthly",
    });
    expect(data.dateDiscovered).toBeDefined();
    expect(freshnessLabel(data.stalenessScore)).toBeTruthy();
  });
});

describe("Confidence Scoring", () => {
  it("scores official sources higher", () => {
    const official = calculateSourceConfidence({
      isOfficial: true,
      isVerified: true,
      trustLevel: "VERIFIED",
      updateFrequency: "WEEKLY",
      hasUrl: true,
      opportunityCount: 10,
      brokenLinkRate: 0,
    });
    const unofficial = calculateSourceConfidence({
      isOfficial: false,
      isVerified: false,
      trustLevel: "LOW",
      updateFrequency: "MANUAL",
      hasUrl: false,
      opportunityCount: 1,
      brokenLinkRate: 5,
    });
    expect(official.overallScore).toBeGreaterThan(unofficial.overallScore);
    expect(official.factors.length).toBe(6);
    expect(official.explanation).toBeTruthy();
  });

  it("reduces opportunity confidence when conflicts exist", () => {
    const withConflict = opportunityConfidence(80, 80, 80, true);
    const without = opportunityConfidence(80, 80, 80, false);
    expect(withConflict).toBeLessThan(without);
  });
});

describe("Missing Information Handling", () => {
  it("identifies missing fields", () => {
    const missing = identifyMissingInfo({
      estimatedValue: 0,
      eligibility: "",
      sourceUrl: null,
      summary: "",
    });
    expect(missing.length).toBeGreaterThan(2);
    expect(missing.some((m) => m.field === "deadline")).toBe(true);
  });

  it("calculates completeness score", () => {
    const complete = calculateCompleteness({
      deadline: new Date(),
      estimatedValue: 5000,
      eligibility: "All residents",
      sourceUrl: "https://example.com",
      summary: "Full details",
    });
    expect(complete).toBeGreaterThan(80);
  });
});

describe("Opportunity Health", () => {
  it("computes health indicators", () => {
    const health = calculateOpportunityHealth({
      confidenceScore: 80,
      completeness: 90,
      freshnessScore: 20,
      sourceReliability: 85,
      missingCount: 1,
      openQuestions: 0,
      recentChanges: 1,
    });
    expect(health.overallHealth).toBeGreaterThan(50);
    expect(healthLabel(health.overallHealth)).toBeTruthy();
  });
});

describe("Audit Logging", () => {
  it("formats audit entries with change details", () => {
    const formatted = formatAuditEntry({
      eventType: "STATUS_CHANGED",
      title: "Verification status changed",
      description: "Badge updated",
      previousValue: "Pending",
      newValue: "Verified",
      timestamp: new Date(),
    });
    expect(formatted).toContain("Pending");
    expect(formatted).toContain("Verified");
    expect(EVENT_TYPE_LABELS.STATUS_CHANGED).toBe("Verification status changed");
  });
});

describe("Historical Tracking", () => {
  it("merges and sorts timeline entries", () => {
    const timeline = mergeTimeline(
      buildTimelineFromDiffs([
        {
          id: "1",
          field: "estimatedValue",
          label: "Funding",
          beforeValue: "10000",
          afterValue: "15000",
          createdAt: new Date("2026-01-01"),
        },
        {
          id: "2",
          field: "deadline",
          label: "Deadline",
          beforeValue: "2026-06-01",
          afterValue: "2026-09-01",
          createdAt: new Date("2026-06-01"),
        },
      ]),
    );
    expect(timeline[0]!.timestamp.getTime()).toBeGreaterThan(timeline[1]!.timestamp.getTime());
    expect(timeline[0]!.category).toBe("Deadline changes");
  });
});

describe("Performance", () => {
  it("handles large conflict detection batches quickly", () => {
    const start = Date.now();
    const fields = Array.from({ length: 1000 }, (_, i) => ({
      field: `field_${i}`,
      label: `Field ${i}`,
      values: [
        { sourceName: "A", value: `${i}`, confidence: 70 },
        { sourceName: "B", value: `${i + 1}`, confidence: 50 },
      ],
    }));
    const conflicts = detectAllConflicts(fields);
    expect(conflicts.length).toBe(1000);
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("calculates confidence for many sources quickly", () => {
    const start = Date.now();
    for (let i = 0; i < 5000; i++) {
      calculateSourceConfidence({
        isOfficial: i % 2 === 0,
        isVerified: true,
        trustLevel: "HIGH",
        updateFrequency: "WEEKLY",
        hasUrl: true,
        opportunityCount: 5,
        brokenLinkRate: 0,
      });
    }
    expect(Date.now() - start).toBeLessThan(1000);
  });
});
