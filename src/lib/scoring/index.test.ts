import { describe, it, expect } from "vitest";
import { calculateLootScore, getScoreLabel } from "@/lib/scoring";
import type { ScoringInput, ProfileMatchInput } from "@/lib/scoring";

const baseOpportunity: ScoringInput = {
  estimatedValue: 5000,
  effortLevel: "LOW",
  isOfficialSource: true,
  hasVerifiedOrg: true,
  deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
  competitionLevel: 4,
  paperworkBurden: 3,
  contractBurden: 2,
  upfrontCost: 0,
  scamRisk: 2,
  repeatability: 6,
  category: "GRANTS",
  locationLimits: "Nationwide",
  eligibility: "Small business owners",
  summary: "Low-interest SBA-backed microloan for small businesses.",
};

const baseProfile: ProfileMatchInput = {
  location: "Texas",
  maxEffortLevel: "MEDIUM",
  grantEligibilityTags: ["small business", "veteran"],
  equipmentNeeds: ["excavator"],
  vehicleNeeds: ["trailer"],
  constructionInterests: ["concrete"],
  creditComfort: "MODERATE",
  willingnessForms: "MEDIUM",
};

describe("calculateLootScore", () => {
  it("scores high-value low-effort official opportunities highly", () => {
    const result = calculateLootScore(baseOpportunity, baseProfile);
    expect(result.totalScore).toBeGreaterThanOrEqual(60);
    expect(result.legitimacyScore).toBeGreaterThanOrEqual(8);
    expect(result.easeScore).toBeGreaterThanOrEqual(8);
  });

  it("penalizes high effort beyond profile max", () => {
    const extreme = { ...baseOpportunity, effortLevel: "EXTREME" as const, eligibility: "General applicants only" };
    const result = calculateLootScore(extreme, { ...baseProfile, maxEffortLevel: "LOW", grantEligibilityTags: [] });
    expect(result.matchScore).toBeLessThan(5);
    expect(result.assumptions.some((a) => a.includes("Effort exceeds"))).toBe(true);
  });

  it("rewards zero upfront cost", () => {
    const result = calculateLootScore(baseOpportunity);
    expect(result.upfrontScore).toBe(10);
  });

  it("penalizes high upfront cost relative to value", () => {
    const expensive = { ...baseOpportunity, upfrontCost: 3000, estimatedValue: 5000 };
    const result = calculateLootScore(expensive);
    expect(result.upfrontScore).toBeLessThanOrEqual(5);
  });

  it("increases urgency score for near deadlines", () => {
    const urgent = {
      ...baseOpportunity,
      deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    };
    const result = calculateLootScore(urgent);
    expect(result.urgencyScore).toBeGreaterThanOrEqual(9);
  });

  it("returns neutral match without profile", () => {
    const result = calculateLootScore(baseOpportunity);
    expect(result.matchScore).toBe(5);
    expect(result.missingData.length).toBeGreaterThan(0);
  });

  it("clamps total score between 0 and 100", () => {
    const terrible = {
      ...baseOpportunity,
      estimatedValue: 0,
      effortLevel: "EXTREME" as const,
      isOfficialSource: false,
      hasVerifiedOrg: false,
      scamRisk: 10,
      upfrontCost: 5000,
      competitionLevel: 10,
      paperworkBurden: 10,
      contractBurden: 10,
      repeatability: 1,
      deadline: null,
    };
    const result = calculateLootScore(terrible);
    expect(result.totalScore).toBeGreaterThanOrEqual(0);
    expect(result.totalScore).toBeLessThanOrEqual(100);
  });

  it("provides explanation text", () => {
    const result = calculateLootScore(baseOpportunity, baseProfile);
    expect(result.explanation.length).toBeGreaterThan(10);
  });
});

describe("getScoreLabel", () => {
  it("labels high scores as Hot Loot", () => {
    expect(getScoreLabel(80)).toBe("Hot Loot");
  });

  it("labels low scores as Skip It", () => {
    expect(getScoreLabel(20)).toBe("Skip It");
  });
});
