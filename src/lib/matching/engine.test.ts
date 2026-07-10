import { describe, it, expect } from "vitest";
import { calculateProfileMatch, getMatchLabel } from "@/lib/matching";
import type { ProfileForMatching, OpportunityForMatching } from "@/lib/matching";

const contractorProfile: ProfileForMatching = {
  name: "Construction Business",
  profileType: "CONSTRUCTION_BUSINESS",
  location: "Austin, Texas",
  businessType: "General Contractor",
  industry: "Construction",
  personalInterests: [],
  businessInterests: ["commercial construction"],
  equipmentNeeds: ["excavator", "skid steer"],
  vehicleNeeds: ["trailer", "work truck"],
  propertyGoals: "",
  homeImprovementNeeds: [],
  homePropertyGoals: "",
  constructionInterests: ["concrete", "framing"],
  grantEligibilityTags: ["small business", "contractor"],
  creditComfort: "MODERATE",
  willingnessForms: "MEDIUM",
  maxPaperworkTolerance: "MEDIUM",
  maxContractTolerance: "MEDIUM",
  preferredCategories: ["TOOLS_EQUIPMENT", "LOANS", "GRANTS", "VEHICLES_TRAILERS"],
  excludedCategories: [],
  preferredEffortLevel: "MEDIUM",
  minimumEstimatedValue: 500,
  localRadiusMiles: 100,
  businessStage: "GROWING",
  maxEffortLevel: "MEDIUM",
};

const baseOpp: OpportunityForMatching = {
  title: "Test",
  category: "GRANTS",
  summary: "Test summary",
  estimatedValue: 1000,
  effortLevel: "MEDIUM",
  locationLimits: "United States",
  eligibility: "small business owners",
  paperworkBurden: 5,
  contractBurden: 3,
  scamRisk: 2,
  riskLevel: "LOW",
  upfrontCost: 0,
};

describe("getMatchLabel", () => {
  it("returns correct labels for score bands", () => {
    expect(getMatchLabel(95)).toBe("Perfect Fit");
    expect(getMatchLabel(80)).toBe("Strong Fit");
    expect(getMatchLabel(65)).toBe("Possible Fit");
    expect(getMatchLabel(45)).toBe("Weak Fit");
    expect(getMatchLabel(20)).toBe("Not a Fit");
  });
});

describe("calculateProfileMatch", () => {
  it("scores local auction as strong fit for Austin contractor needing trucks", () => {
    const result = calculateProfileMatch(contractorProfile, {
      ...baseOpp,
      title: "City Surplus Auction — Used Fleet Trucks",
      category: "AUCTIONS",
      summary: "Municipal surplus auction featuring decommissioned fleet vehicles and trailers.",
      estimatedValue: 8000,
      effortLevel: "LOW",
      locationLimits: "Local pickup required — Austin, TX area",
      eligibility: "Public auction — open to all bidders",
    });
    expect(result.matchScore).toBeGreaterThanOrEqual(60);
    expect(["Perfect Fit", "Strong Fit", "Possible Fit"]).toContain(result.matchLabel);
    expect(result.whyMatches.length).toBeGreaterThan(0);
  });

  it("scores scam grant as not a fit for debt-averse personal profile", () => {
    const personalProfile: ProfileForMatching = {
      ...contractorProfile,
      name: "Personal",
      profileType: "PERSONAL",
      creditComfort: "AVOID_DEBT",
      preferredCategories: ["REBATES", "TAX_CREDITS"],
      excludedCategories: ["GRANTS"],
      minimumEstimatedValue: 100,
    };
    const result = calculateProfileMatch(personalProfile, {
      ...baseOpp,
      title: "SCAM: Government Grant Processing Fee",
      category: "GRANTS",
      summary: "Pay $299 processing fee to release $25,000 grant funds.",
      estimatedValue: 25000,
      effortLevel: "MINIMAL",
      scamRisk: 10,
      riskLevel: "CRITICAL",
      upfrontCost: 299,
      eligibility: "",
    });
    expect(result.matchScore).toBeLessThan(60);
    expect(result.whyNotMatches.length).toBeGreaterThan(0);
  });

  it("flags excluded categories as not a fit", () => {
    const result = calculateProfileMatch(
      { ...contractorProfile, excludedCategories: ["LOANS"] },
      { ...baseOpp, category: "LOANS", title: "SBA Microloan", summary: "Small business loan" }
    );
    expect(result.dimensions.find((d) => d.dimension === "Category")?.score).toBe(0);
    expect(result.whyNotMatches.some((w) => w.includes("Category"))).toBe(true);
  });

  it("reports missing profile info", () => {
    const sparseProfile: ProfileForMatching = {
      ...contractorProfile,
      location: "",
      industry: "",
      businessType: "",
      grantEligibilityTags: [],
      preferredCategories: [],
      personalInterests: [],
      businessInterests: [],
      minimumEstimatedValue: 0,
    };
    const result = calculateProfileMatch(sparseProfile, baseOpp);
    expect(result.missingProfileInfo.length).toBeGreaterThan(0);
    expect(result.suggestedUpdates.length).toBeGreaterThan(0);
  });

  it("penalizes opportunities below minimum value", () => {
    const result = calculateProfileMatch(
      { ...contractorProfile, minimumEstimatedValue: 5000 },
      { ...baseOpp, estimatedValue: 200, title: "Small coupon discount", summary: "20% off tools" }
    );
    const valueDim = result.dimensions.find((d) => d.dimension === "Value Threshold");
    expect(valueDim?.score).toBeLessThanOrEqual(4);
  });

  it("rewards loan fit for comfortable credit profile", () => {
    const result = calculateProfileMatch(
      { ...contractorProfile, creditComfort: "COMFORTABLE" },
      {
        ...baseOpp,
        category: "LOANS",
        title: "SBA Microloan",
        summary: "Low-interest loan for small businesses and contractors.",
        estimatedValue: 50000,
      }
    );
    const riskDim = result.dimensions.find((d) => d.dimension === "Risk Tolerance");
    expect(riskDim?.score).toBeGreaterThanOrEqual(7);
  });
});
