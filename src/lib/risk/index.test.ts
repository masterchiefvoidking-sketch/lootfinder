import { describe, it, expect } from "vitest";
import {
  detectRiskFlags,
  calculateOverallRiskLevel,
  isLikelyScam,
  getRiskFlagLabel,
} from "@/lib/risk";
import type { RiskDetectionInput } from "@/lib/risk";

const cleanOpportunity: RiskDetectionInput = {
  title: "SBA Microloan Program",
  summary: "Low-interest loan for small businesses through verified SBA lenders.",
  estimatedValue: 50000,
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
  upfrontCost: 0,
  eligibility: "US small businesses with fewer than 500 employees",
  deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  sourceUrl: "https://www.sba.gov",
};

describe("detectRiskFlags", () => {
  it("returns no flags for clean official opportunities", () => {
    const flags = detectRiskFlags(cleanOpportunity);
    const criticalOrHigh = flags.filter((f) => f.severity === "CRITICAL" || f.severity === "HIGH");
    expect(criticalOrHigh.length).toBe(0);
  });

  it("flags upfront fees", () => {
    const flags = detectRiskFlags({ ...cleanOpportunity, requiresUpfrontFee: true });
    expect(flags.some((f) => f.type === "UPFRONT_FEE")).toBe(true);
  });

  it("flags fake grant language with upfront fee", () => {
    const flags = detectRiskFlags({
      ...cleanOpportunity,
      title: "Government Grant Award",
      requiresUpfrontFee: true,
      isOfficialSource: false,
    });
    expect(flags.some((f) => f.type === "FAKE_GRANT_LANGUAGE")).toBe(true);
  });

  it("flags sensitive info requests", () => {
    const flags = detectRiskFlags({ ...cleanOpportunity, requiresSensitiveInfo: true });
    expect(flags.some((f) => f.type === "SENSITIVE_INFO_EARLY")).toBe(true);
    expect(flags.find((f) => f.type === "SENSITIVE_INFO_EARLY")?.severity).toBe("CRITICAL");
  });

  it("flags predatory APR", () => {
    const flags = detectRiskFlags({ ...cleanOpportunity, predatoryApr: true });
    expect(flags.some((f) => f.type === "PREDATORY_APR")).toBe(true);
  });

  it("flags wire transfer language in text", () => {
    const flags = detectRiskFlags({
      ...cleanOpportunity,
      summary: "Send payment via wire transfer to claim your prize.",
      isOfficialSource: false,
    });
    expect(flags.some((f) => f.explanation.includes("wire transfer"))).toBe(true);
  });

  it("flags missing eligibility", () => {
    const flags = detectRiskFlags({ ...cleanOpportunity, eligibility: "" });
    expect(flags.some((f) => f.type === "NO_CLEAR_ELIGIBILITY")).toBe(true);
  });

  it("flags unverified organizations", () => {
    const flags = detectRiskFlags({ ...cleanOpportunity, hasVerifiedOrg: false });
    expect(flags.some((f) => f.type === "NO_VERIFIED_ORG")).toBe(true);
  });

  it("flags too-good-to-be-true unofficial high values", () => {
    const flags = detectRiskFlags({
      ...cleanOpportunity,
      estimatedValue: 100000,
      isOfficialSource: false,
    });
    expect(flags.some((f) => f.type === "TOO_GOOD_TO_BE_TRUE")).toBe(true);
  });
});

describe("calculateOverallRiskLevel", () => {
  it("returns LOW for no flags", () => {
    expect(calculateOverallRiskLevel([])).toBe("LOW");
  });

  it("returns CRITICAL when any critical flag present", () => {
    const flags = detectRiskFlags({ ...cleanOpportunity, requiresSensitiveInfo: true });
    expect(calculateOverallRiskLevel(flags)).toBe("CRITICAL");
  });

  it("returns HIGH for multiple high severity flags", () => {
    const flags = detectRiskFlags({
      ...cleanOpportunity,
      requiresUpfrontFee: true,
      hasHiddenSubscription: true,
      isOfficialSource: false,
      sourceUrl: null,
    });
    expect(["HIGH", "CRITICAL"]).toContain(calculateOverallRiskLevel(flags));
  });
});

describe("isLikelyScam", () => {
  it("identifies scam patterns", () => {
    const flags = detectRiskFlags({
      ...cleanOpportunity,
      fakeGrantLanguage: true,
      requiresUpfrontFee: true,
    });
    expect(isLikelyScam(flags)).toBe(true);
  });

  it("does not flag clean opportunities as scams", () => {
    const flags = detectRiskFlags(cleanOpportunity);
    expect(isLikelyScam(flags)).toBe(false);
  });
});

describe("getRiskFlagLabel", () => {
  it("formats flag type labels", () => {
    expect(getRiskFlagLabel("UPFRONT_FEE")).toBe("Upfront Fee");
    expect(getRiskFlagLabel("FAKE_GRANT_LANGUAGE")).toBe("Fake Grant Language");
  });
});
