import { describe, it, expect } from "vitest";
import {
  analyzeOpportunity,
  compareOpportunities,
  opportunityToAnalystInput,
  calculateConfidence,
  SAFETY_DISCLAIMERS,
} from "@/lib/analyst";
import type { AnalystInput } from "@/lib/analyst";
import type { ProfileForMatching } from "@/lib/matching";

const baseInput = (): AnalystInput => ({
  id: "test-1",
  title: "SBA Microloan — Up to $50K",
  category: "LOANS",
  summary: "Low-interest SBA-backed microloan for small businesses through certified lenders.",
  estimatedValue: 50000,
  effortLevel: "MEDIUM",
  estimatedTimeMinutes: 120,
  deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
  locationLimits: "Nationwide — US small businesses",
  eligibility: "Small business owners, startups, sole proprietors with business plan",
  sourceUrl: "https://www.sba.gov/funding-programs/loans/microloans",
  recommendedAction: "Contact your local SBA microlender",
  paperworkBurden: 6,
  contractBurden: 4,
  upfrontCost: 0,
  scamRisk: 1,
  riskLevel: "LOW",
  repeatability: 3,
  isOfficialSource: true,
  hasVerifiedOrg: true,
  requiresUpfrontFee: false,
  hasVagueTerms: false,
  requiresSensitiveInfo: false,
  hasHiddenSubscription: false,
  hasLongContract: false,
  requiresPersonalGuarantee: false,
  predatoryApr: false,
  fakeGrantLanguage: false,
  createdAt: new Date(),
  lootScore: 82,
  scoreBand: "Strong Loot",
  riskFlags: [],
  source: { name: "SBA.gov", isVerified: true, trustLevel: "VERIFIED", type: "SBA" },
});

const contractorProfile: ProfileForMatching = {
  name: "Construction",
  profileType: "CONSTRUCTION_BUSINESS",
  location: "Austin, Texas",
  businessType: "General Contractor",
  industry: "Construction",
  personalInterests: [],
  businessInterests: [],
  equipmentNeeds: [],
  vehicleNeeds: [],
  propertyGoals: "",
  homeImprovementNeeds: [],
  homePropertyGoals: "",
  constructionInterests: [],
  grantEligibilityTags: ["small business"],
  creditComfort: "MODERATE",
  willingnessForms: "MEDIUM",
  maxPaperworkTolerance: "MEDIUM",
  maxContractTolerance: "MEDIUM",
  preferredCategories: ["LOANS"],
  excludedCategories: [],
  preferredEffortLevel: "MEDIUM",
  minimumEstimatedValue: 1000,
  localRadiusMiles: 50,
  businessStage: "GROWING",
  maxEffortLevel: "MEDIUM",
};

describe("analyzeOpportunity", () => {
  it("produces executive summary with all required fields", () => {
    const result = analyzeOpportunity(baseInput());
    expect(result.executiveSummary.opportunityType).toBe("Loans");
    expect(result.executiveSummary.estimatedValue).toBe(50000);
    expect(result.executiveSummary.confidenceScore).toBeGreaterThan(0);
    expect(result.executiveSummary.overallRecommendation).toBeDefined();
    expect(result.executiveSummary.nextBestAction).toBeTruthy();
    expect(result.executiveSummary.recommendationReasoning).toBeTruthy();
  });

  it("includes explainability with cited factors", () => {
    const result = analyzeOpportunity(baseInput());
    expect(result.explainability.positiveSignals.length).toBeGreaterThan(0);
    expect(result.explainability.confidenceFactors.length).toBeGreaterThan(0);
    expect(result.explainability.unknownInformation).toBeDefined();
  });

  it("never includes guarantee language in outputs", () => {
    const result = analyzeOpportunity(baseInput());
    const allText = JSON.stringify(result).toLowerCase();
    expect(allText).not.toContain("guaranteed approval");
    expect(allText).not.toContain("guaranteed funding");
    expect(result.safetyDisclaimers).toEqual(SAFETY_DISCLAIMERS);
  });

  it("answers primary objectives in breakdown", () => {
    const result = analyzeOpportunity(baseInput());
    expect(result.breakdown.whatIsThis).toContain("SBA");
    expect(result.breakdown.whyDoesItExist).toBeTruthy();
    expect(result.breakdown.whoIsItFor).toBeTruthy();
    expect(result.breakdown.whatToVerify.length).toBeGreaterThan(0);
    expect(result.breakdown.whatToDoNext.length).toBeGreaterThan(0);
  });
});

describe("grant analysis", () => {
  it("distinguishes confirmed vs estimated eligibility", () => {
    const input = { ...baseInput(), category: "GRANTS" as const, title: "Small Business Grant" };
    const result = analyzeOpportunity(input, { profile: contractorProfile });
    expect(result.categoryAnalysis.grant).toBeDefined();
    expect(result.categoryAnalysis.grant!.profileQualification.isEstimate).toBe(true);
    expect(result.breakdown.eligibility.unknown.length + result.breakdown.eligibility.confirmed.length).toBeGreaterThan(0);
  });
});

describe("loan analysis", () => {
  it("highlights missing information for loans", () => {
    const input = { ...baseInput(), eligibility: "", sourceUrl: null };
    const result = analyzeOpportunity(input);
    expect(result.categoryAnalysis.loan).toBeDefined();
    expect(result.categoryAnalysis.loan!.missingInformation.length).toBeGreaterThan(0);
    expect(result.explainability.unknownInformation.length).toBeGreaterThan(0);
  });

  it("flags predatory APR in loan analysis", () => {
    const input = { ...baseInput(), predatoryApr: true, scamRisk: 8 };
    const result = analyzeOpportunity(input);
    expect(result.categoryAnalysis.loan!.disadvantages.some((d) => d.includes("Predatory"))).toBe(true);
    expect(["SKIP", "RESEARCH_FURTHER"]).toContain(result.executiveSummary.overallRecommendation);
  });
});

describe("deal analysis", () => {
  it("analyzes marketplace deals", () => {
    const input = {
      ...baseInput(),
      category: "DISCOUNTS" as const,
      title: "20% Off Tools",
      estimatedValue: 200,
      effortLevel: "MINIMAL" as const,
    };
    const result = analyzeOpportunity(input);
    expect(result.categoryAnalysis.deal).toBeDefined();
    expect(result.categoryAnalysis.deal!.estimatedSavings).toContain("200");
  });
});

describe("auction analysis", () => {
  it("summarizes auction risks and costs", () => {
    const input = {
      ...baseInput(),
      category: "AUCTIONS" as const,
      title: "Fleet Truck Auction",
      locationLimits: "Local pickup required — Austin, TX",
    };
    const result = analyzeOpportunity(input);
    expect(result.categoryAnalysis.auction).toBeDefined();
    expect(result.categoryAnalysis.auction!.knownRisks.length).toBeGreaterThan(0);
    expect(result.categoryAnalysis.auction!.estimatedTotalAcquisitionCost).toBeTruthy();
  });
});

describe("rebate analysis", () => {
  it("explains rebate requirements and failure reasons", () => {
    const input = { ...baseInput(), category: "REBATES" as const, title: "Heat Pump Rebate" };
    const result = analyzeOpportunity(input);
    expect(result.categoryAnalysis.rebate).toBeDefined();
    expect(result.categoryAnalysis.rebate!.commonFailureReasons.length).toBeGreaterThan(0);
    expect(result.categoryAnalysis.rebate!.requiredDocumentation.length).toBeGreaterThan(0);
  });
});

describe("low confidence scenarios", () => {
  it("recommends research when data is sparse", () => {
    const input: AnalystInput = {
      ...baseInput(),
      summary: "Unknown deal",
      eligibility: "",
      sourceUrl: null,
      deadline: null,
      isOfficialSource: false,
      hasVerifiedOrg: false,
      lootScore: 45,
      riskFlags: [{ type: "VAGUE_TERMS", severity: "MEDIUM", explanation: "Unclear terms" }],
    };
    const result = analyzeOpportunity(input);
    expect(result.executiveSummary.confidenceLevel).toBe("low");
    expect(["RESEARCH_FURTHER", "SKIP", "COMPARE_ALTERNATIVES", "MONITOR"]).toContain(
      result.executiveSummary.overallRecommendation
    );
  });
});

describe("contradictory information", () => {
  it("reduces confidence when high value meets scam indicators", () => {
    const input = {
      ...baseInput(),
      estimatedValue: 100000,
      isOfficialSource: false,
      requiresUpfrontFee: true,
      scamRisk: 9,
      fakeGrantLanguage: true,
      riskFlags: [
        { type: "UPFRONT_FEE", severity: "HIGH", explanation: "Fee required" },
        { type: "FAKE_GRANT_LANGUAGE", severity: "CRITICAL", explanation: "Fake grant" },
      ],
    };
    const result = analyzeOpportunity(input);
    expect(result.executiveSummary.confidenceScore).toBeLessThan(60);
    expect(result.executiveSummary.overallRecommendation).toBe("SKIP");
  });
});

describe("compareOpportunities", () => {
  it("compares multiple opportunities with tradeoffs", () => {
    const a = baseInput();
    const b = { ...baseInput(), id: "test-2", title: "Small Coupon", estimatedValue: 50, lootScore: 40, effortLevel: "MINIMAL" as const };
    const result = compareOpportunities([a, b]);
    expect(result.dimensions.length).toBeGreaterThan(0);
    expect(result.tradeoffs).toHaveLength(2);
    expect(result.summary).toBeTruthy();
    expect(result.recommendation).toBeTruthy();
  });

  it("handles single opportunity gracefully", () => {
    const result = compareOpportunities([baseInput()]);
    expect(result.summary).toContain("at least two");
  });
});

describe("calculateConfidence", () => {
  it("decreases when key information is missing", () => {
    const full = calculateConfidence(baseInput());
    const sparse = calculateConfidence({
      ...baseInput(),
      eligibility: "",
      sourceUrl: null,
      deadline: null,
      summary: "",
    });
    expect(sparse.score).toBeLessThan(full.score);
  });
});

describe("recommendation consistency", () => {
  it("produces consistent results for same input", () => {
    const input = baseInput();
    const a = analyzeOpportunity(input);
    const b = analyzeOpportunity(input);
    expect(a.executiveSummary.overallRecommendation).toBe(b.executiveSummary.overallRecommendation);
    expect(a.executiveSummary.confidenceScore).toBe(b.executiveSummary.confidenceScore);
  });
});

describe("personalization", () => {
  it("includes profile-based notes", () => {
    const result = analyzeOpportunity(baseInput(), { profile: contractorProfile });
    expect(result.personalizationNotes.some((n) => n.includes("Industry") || n.includes("Location"))).toBe(true);
  });
});

describe("opportunityToAnalystInput", () => {
  it("maps opportunity fields correctly", () => {
    const input = opportunityToAnalystInput({
      ...baseInput(),
      score: { totalScore: 82, scoreBand: "Strong" },
    });
    expect(input.lootScore).toBe(82);
  });
});
