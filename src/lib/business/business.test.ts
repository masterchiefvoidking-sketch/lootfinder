import { describe, it, expect } from "vitest";
import { BUSINESS_DOMAINS, inferDomainFromCategory, inferDomainFromText } from "./domains";
import { computeBusinessWealthSignals } from "./scoring";
import { recalculateBundleTotals } from "./bundles";
import type { ProfileForMatching } from "@/lib/matching/types";

const constructionProfile: ProfileForMatching = {
  name: "GC Test",
  profileType: "CONSTRUCTION_BUSINESS",
  location: "Austin, TX",
  businessType: "General Contractor",
  industry: "Construction",
  personalInterests: [],
  businessInterests: ["government contracts"],
  equipmentNeeds: ["excavator"],
  vehicleNeeds: [],
  propertyGoals: "",
  homeImprovementNeeds: [],
  homePropertyGoals: "",
  constructionInterests: ["roofing", "siding"],
  grantEligibilityTags: ["small business"],
  creditComfort: "MODERATE",
  willingnessForms: "MEDIUM",
  maxPaperworkTolerance: "MEDIUM",
  maxContractTolerance: "MEDIUM",
  preferredCategories: ["GRANTS", "REBATES"],
  excludedCategories: [],
  preferredEffortLevel: "MEDIUM",
  minimumEstimatedValue: 1000,
  localRadiusMiles: 50,
  businessStage: "GROWING",
  maxEffortLevel: "HIGH",
  trades: ["roofing"],
  statesServed: ["TX"],
};

describe("Business opportunity domains", () => {
  it("defines all 13 canonical domains", () => {
    expect(Object.keys(BUSINESS_DOMAINS)).toHaveLength(13);
  });

  it("infers construction incentive from rebate text", () => {
    const domains = inferDomainFromText("HVAC rebate weatherization program");
    expect(domains).toContain("CONSTRUCTION_INCENTIVE");
  });

  it("maps grant category to government grant domain", () => {
    expect(inferDomainFromCategory("GRANTS")).toContain("GOVERNMENT_GRANT");
  });
});

describe("Business wealth scoring", () => {
  it("scores construction rebates higher for construction profile", () => {
    const withProfile = computeBusinessWealthSignals({
      title: "Roofing rebate program",
      summary: "Siding and roofing incentive for contractors",
      category: "REBATES",
      estimatedValue: 25000,
      effortLevel: "LOW",
      deadline: new Date(Date.now() + 14 * 86400000),
      profile: constructionProfile,
    });
    const withoutProfile = computeBusinessWealthSignals({
      title: "Roofing rebate program",
      summary: "Siding and roofing incentive",
      category: "REBATES",
      estimatedValue: 25000,
      effortLevel: "LOW",
      deadline: new Date(Date.now() + 14 * 86400000),
    });
    expect(withProfile.score).toBeGreaterThan(withoutProfile.score);
    expect(withProfile.explanations.length).toBeGreaterThan(0);
  });

  it("includes explainable signal breakdown", () => {
    const signals = computeBusinessWealthSignals({
      title: "SBA grant",
      summary: "Small business funding",
      category: "GRANTS",
      estimatedValue: 100000,
      effortLevel: "MEDIUM",
      deadline: null,
      profile: constructionProfile,
    });
    expect(signals.revenuePotential).toBeGreaterThan(0);
    expect(signals.missingInputs).toContain("deadline");
  });
});

describe("Bundle calculations", () => {
  it("exports recalculateBundleTotals function", () => {
    expect(typeof recalculateBundleTotals).toBe("function");
  });
});
