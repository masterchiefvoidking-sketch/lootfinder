import { describe, it, expect } from "vitest";
import { calculateLootScore, getScoreLabel, getScoreBand } from "@/lib/scoring";
import type { ScoringInput, ProfileMatchInput } from "@/lib/scoring";

const contractorProfile: ProfileMatchInput = {
  location: "Austin, Texas",
  businessType: "General Contractor",
  industry: "Construction",
  maxEffortLevel: "MEDIUM",
  grantEligibilityTags: ["small business", "veteran"],
  equipmentNeeds: ["excavator"],
  vehicleNeeds: ["trailer"],
  constructionInterests: ["concrete"],
  creditComfort: "MODERATE",
  willingnessForms: "MEDIUM",
};

function base(overrides: Partial<ScoringInput> = {}): ScoringInput {
  return {
    title: "Test Opportunity",
    estimatedValue: 5000,
    effortLevel: "LOW",
    isOfficialSource: true,
    hasVerifiedOrg: true,
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    competitionLevel: 4,
    paperworkBurden: 3,
    contractBurden: 2,
    upfrontCost: 0,
    scamRisk: 2,
    repeatability: 5,
    category: "GRANTS",
    locationLimits: "Nationwide",
    eligibility: "Small business owners and veterans",
    summary: "Official grant program for small businesses.",
    sourceUrl: "https://www.sba.gov/grant",
    ...overrides,
  };
}

describe("high-value grant", () => {
  it("scores strongly with eligibility and location match", () => {
    const result = calculateLootScore(
      base({
        title: "SBA Growth Grant — $25,000",
        estimatedValue: 25000,
        category: "GRANTS",
        effortLevel: "MEDIUM",
        eligibility: "Small business owners and veteran-owned businesses",
        summary: "Federal grant for growing small businesses in construction.",
      }),
      contractorProfile
    );
    expect(result.totalScore).toBeGreaterThanOrEqual(60);
    expect(result.valueScore).toBeGreaterThanOrEqual(8);
    expect(result.mainReasons.length).toBeGreaterThan(0);
    expect(result.recommendedAction).not.toBe("ignore");
  });
});

describe("low-value coupon", () => {
  it("scores low priority for small discount", () => {
    const result = calculateLootScore(
      base({
        title: "5% Off Next Purchase",
        estimatedValue: 5,
        category: "DISCOUNTS",
        effortLevel: "MINIMAL",
        summary: "Small coupon for online purchase.",
      }),
      contractorProfile
    );
    expect(result.totalScore).toBeLessThan(60);
    expect(result.valueScore).toBeLessThanOrEqual(4);
    expect(result.whyLow.some((r) => r.toLowerCase().includes("value"))).toBe(true);
  });
});

describe("scammy fake grant", () => {
  it("heavily penalizes fake grant with upfront fee", () => {
    const result = calculateLootScore(
      base({
        title: "You Won a $25,000 Government Grant!",
        estimatedValue: 25000,
        isOfficialSource: false,
        hasVerifiedOrg: false,
        sourceUrl: null,
        requiresUpfrontFee: true,
        upfrontCost: 299,
        fakeGrantLanguage: true,
        scamRisk: 10,
        summary: "Pay processing fee to release your grant funds via wire transfer.",
      })
    );
    expect(result.totalScore).toBeLessThan(40);
    expect(result.scoreBand).toBe("Skip / Bad Loot");
    expect(result.riskWarnings.length).toBeGreaterThanOrEqual(2);
    expect(result.recommendedAction).toBe("ignore");
  });
});

describe("predatory loan", () => {
  it("penalizes predatory APR and personal guarantee", () => {
    const result = calculateLootScore(
      base({
        title: "Fast Business Cash",
        category: "LOANS",
        estimatedValue: 10000,
        predatoryApr: true,
        requiresPersonalGuarantee: true,
        requiresHardCreditPull: true,
        hasVagueTerms: true,
        scamRisk: 8,
        summary: "Quick cash with 89% APR. Personal guarantee required.",
      })
    );
    expect(result.totalScore).toBeLessThan(50);
    expect(result.riskPenaltyTotal).toBeGreaterThanOrEqual(30);
    expect(result.riskWarnings).toContain("Predatory APR");
    expect(result.recommendedAction).toBe("ignore");
  });
});

describe("easy rebate", () => {
  it("scores well for low-effort official rebate", () => {
    const result = calculateLootScore(
      base({
        title: "Energy Star Rebate — $500",
        category: "REBATES",
        estimatedValue: 500,
        effortLevel: "MINIMAL",
        paperworkBurden: 2,
        summary: "Mail-in rebate for qualifying appliance purchase.",
        sourceUrl: "https://energystar.gov/rebate",
      }),
      contractorProfile
    );
    expect(result.totalScore).toBeGreaterThanOrEqual(60);
    expect(result.easeScore).toBeGreaterThanOrEqual(8);
    expect(result.easeDescription).toMatch(/click|5 minutes|15 minutes/i);
    expect(result.whyHigh.some((r) => r.toLowerCase().includes("easy"))).toBe(true);
  });
});

describe("expired deal", () => {
  it("scores zero urgency and flags expired deadline", () => {
    const result = calculateLootScore(
      base({
        deadline: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      }),
      contractorProfile
    );
    expect(result.urgencyScore).toBe(0);
    expect(result.missingData.some((m) => m.includes("expired") || m.includes("passed"))).toBe(true);
    expect(result.whyLow.some((r) => r.toLowerCase().includes("expired"))).toBe(true);
  });
});

describe("location-mismatched opportunity", () => {
  it("penalizes when location does not match profile", () => {
    const result = calculateLootScore(
      base({
        locationLimits: "Alaska residents only",
        eligibility: "Must reside in Alaska",
      }),
      contractorProfile
    );
    expect(result.locationScore).toBeLessThanOrEqual(3);
    expect(result.whyLow.some((r) => r.toLowerCase().includes("location"))).toBe(true);
  });
});

describe("duplicate opportunity", () => {
  it("applies duplicate penalty", () => {
    const result = calculateLootScore(base({ isDuplicate: true }), contractorProfile);
    const noDupe = calculateLootScore(base({ isDuplicate: false }), contractorProfile);
    expect(result.totalScore).toBeLessThan(noDupe.totalScore);
    expect(result.riskWarnings).toContain("Duplicate opportunity");
  });
});

describe("missing deadline", () => {
  it("notes missing deadline in missing data", () => {
    const result = calculateLootScore(base({ deadline: null }), contractorProfile);
    expect(result.missingData.some((m) => m.toLowerCase().includes("deadline"))).toBe(true);
    expect(result.improvements.some((m) => m.toLowerCase().includes("deadline"))).toBe(true);
  });
});

describe("strong local business program", () => {
  it("scores high for local program matching business profile", () => {
    const result = calculateLootScore(
      base({
        title: "Austin Small Business Recovery Grant",
        category: "LOCAL_PROGRAMS",
        estimatedValue: 15000,
        locationLimits: "Austin, Texas metro area",
        eligibility: "Small business owners in construction industry",
        summary: "City of Austin grant for general contractors and construction businesses.",
        effortLevel: "MEDIUM",
        paperworkBurden: 4,
      }),
      contractorProfile
    );
    expect(result.totalScore).toBeGreaterThanOrEqual(65);
    expect(result.locationScore).toBeGreaterThanOrEqual(8);
    expect(result.businessRelevanceScore).toBeGreaterThanOrEqual(6);
    expect(result.mainReasons.length).toBeGreaterThan(0);
  });
});

describe("score bands", () => {
  it("labels legendary loot at 90+", () => {
    expect(getScoreLabel(95)).toBe("Legendary Loot");
    expect(getScoreBand(95).min).toBe(90);
  });

  it("labels strong loot at 75-89", () => {
    expect(getScoreLabel(80)).toBe("Strong Loot");
  });

  it("labels maybe worth it at 60-74", () => {
    expect(getScoreLabel(65)).toBe("Maybe Worth It");
  });

  it("labels low priority at 40-59", () => {
    expect(getScoreLabel(50)).toBe("Low Priority");
  });

  it("labels skip at 0-39", () => {
    expect(getScoreLabel(20)).toBe("Skip / Bad Loot");
  });
});

describe("required output fields", () => {
  it("includes all required audit fields", () => {
    const result = calculateLootScore(base(), contractorProfile);
    expect(result.totalScore).toBeGreaterThanOrEqual(0);
    expect(result.totalScore).toBeLessThanOrEqual(100);
    expect(result.scoreBand).toBeTruthy();
    expect(result.explanation.length).toBeGreaterThan(10);
    expect(Array.isArray(result.mainReasons)).toBe(true);
    expect(Array.isArray(result.riskWarnings)).toBe(true);
    expect(Array.isArray(result.missingData)).toBe(true);
    expect(["act_now", "save", "ignore"]).toContain(result.recommendedAction);
    expect(result.easeDescription).toBeTruthy();
    expect(result.audit.riskPenalties).toBeDefined();
  });
});

describe("clamps score 0-100", () => {
  it("never exceeds bounds", () => {
    const terrible = base({
      estimatedValue: 0,
      effortLevel: "EXTREME",
      isOfficialSource: false,
      hasVerifiedOrg: false,
      scamRisk: 10,
      upfrontCost: 5000,
      requiresUpfrontFee: true,
      fakeGrantLanguage: true,
      predatoryApr: true,
      deadline: null,
    });
    const result = calculateLootScore(terrible);
    expect(result.totalScore).toBeGreaterThanOrEqual(0);
    expect(result.totalScore).toBeLessThanOrEqual(100);
  });
});
