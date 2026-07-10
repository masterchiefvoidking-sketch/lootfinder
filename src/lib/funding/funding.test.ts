import { describe, it, expect } from "vitest";
import { checkCompatibility, checkAllCompatibilities, canIncludeInStack } from "./compatibility";
import { buildFundingStack } from "./stack-builder";
import { calculateGapAnalysis } from "./gap-analysis";
import { buildProjectTimeline } from "./timeline";
import { analyzeRisks } from "./risk-analysis";
import { buildScenario, compareScenarios, DEFAULT_SCENARIOS } from "./scenarios";
import { generateRoadmap, generateDocumentChecklist } from "./roadmap";
import { toCSV, buildReportData } from "./export";
import type { FundingSourceInput } from "./types";

const baseSources = (): FundingSourceInput[] => [
  { id: "1", sourceType: "REBATE", name: "Manufacturer Rebate", amount: 2000, valueStatus: "ESTIMATED" },
  { id: "2", sourceType: "UTILITY_INCENTIVE", name: "Utility Rebate", amount: 1500, valueStatus: "ESTIMATED" },
  { id: "3", sourceType: "GRANT", name: "Local Grant", amount: 5000, valueStatus: "ESTIMATED" },
  { id: "4", sourceType: "LOW_INTEREST_LOAN", name: "Green Loan", amount: 10000, valueStatus: "ESTIMATED" },
  { id: "5", sourceType: "OWNER_INVESTMENT", name: "Owner Cash", amount: 5000, valueStatus: "USER_ENTERED" },
];

describe("Compatibility logic", () => {
  it("prohibits tax credit + rebate combination", () => {
    const result = checkCompatibility({
      sourceA: { id: "a", sourceType: "TAX_CREDIT", name: "Tax Credit" },
      sourceB: { id: "b", sourceType: "REBATE", name: "Rebate" },
    });
    expect(result.result).toBe("CANNOT_COMBINE");
  });

  it("allows owner investment with anything", () => {
    const result = checkCompatibility({
      sourceA: { id: "a", sourceType: "OWNER_INVESTMENT", name: "Cash" },
      sourceB: { id: "b", sourceType: "GRANT", name: "Grant" },
    });
    expect(result.result).toBe("CAN_COMBINE");
  });

  it("requires verification for grant + loan", () => {
    const result = checkCompatibility({
      sourceA: { id: "a", sourceType: "GRANT", name: "Grant" },
      sourceB: { id: "b", sourceType: "LOW_INTEREST_LOAN", name: "Loan" },
    });
    expect(result.result).toBe("REQUIRES_VERIFICATION");
  });

  it("checks all pairs", () => {
    const checks = checkAllCompatibilities([
      { id: "1", sourceType: "GRANT", name: "Grant" },
      { id: "2", sourceType: "REBATE", name: "Rebate" },
      { id: "3", sourceType: "OWNER_INVESTMENT", name: "Cash" },
    ]);
    expect(checks.length).toBe(3);
  });

  it("blocks incompatible source from stack", () => {
    const result = canIncludeInStack(
      { id: "new", sourceType: "TAX_CREDIT", name: "Tax Credit" },
      [{ id: "1", sourceType: "REBATE", name: "Rebate" }]
    );
    expect(result.allowed).toBe(false);
  });
});

describe("Stack generation", () => {
  it("builds compatible funding stack", () => {
    const stack = buildFundingStack(35000, baseSources());
    expect(stack.items.length).toBeGreaterThan(0);
    expect(stack.estimatedOutOfPocket).toBeLessThan(35000);
    expect(stack.equipmentCost).toBe(35000);
  });

  it("excludes incompatible sources with warnings", () => {
    const sources: FundingSourceInput[] = [
      ...baseSources(),
      { id: "6", sourceType: "TAX_CREDIT", name: "Tax Credit", amount: 3000, valueStatus: "ESTIMATED" },
    ];
    const stack = buildFundingStack(35000, sources);
    const hasTaxCredit = stack.items.some((i) => i.sourceType === "TAX_CREDIT");
    const hasRebate = stack.items.some((i) => i.sourceType === "REBATE");
    expect(!(hasTaxCredit && hasRebate)).toBe(true);
  });

  it("orders incentives before financing", () => {
    const stack = buildFundingStack(35000, baseSources());
    const loanIdx = stack.items.findIndex((i) => i.sourceType === "LOW_INTEREST_LOAN");
    const rebateIdx = stack.items.findIndex((i) => i.sourceType === "REBATE");
    if (loanIdx >= 0 && rebateIdx >= 0) {
      expect(rebateIdx).toBeLessThan(loanIdx);
    }
  });
});

describe("Gap analysis", () => {
  it("separates confirmed from potential funding", () => {
    const gap = calculateGapAnalysis({
      projectBudget: 50000,
      sources: [
        { amount: 10000, valueStatus: "CONFIRMED" },
        { amount: 15000, valueStatus: "ESTIMATED" },
        { amount: 5000, valueStatus: "USER_ENTERED" },
      ],
    });
    expect(gap.confirmedFunding).toBe(10000);
    expect(gap.potentialFunding).toBe(20000);
    expect(gap.remainingGap).toBe(20000);
    expect(gap.labels.potentialFunding).toBe("estimated");
  });

  it("calculates monthly financing", () => {
    const gap = calculateGapAnalysis({
      projectBudget: 100000,
      sources: [{ amount: 20000, valueStatus: "CONFIRMED" }],
      loanAmount: 80000,
      loanTermMonths: 60,
      interestRate: 0.06,
    });
    expect(gap.estimatedMonthlyFinancing).toBeGreaterThan(1000);
  });
});

describe("Timeline creation", () => {
  it("builds timeline from source deadlines", () => {
    const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const events = buildProjectTimeline(
      [{ name: "Grant", applicationDeadline: deadline, valueStatus: "ESTIMATED", reviewPeriodDays: 30 }],
      new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
    );
    expect(events.length).toBeGreaterThanOrEqual(2);
    expect(events.some((e) => e.type === "deadline")).toBe(true);
    expect(events.some((e) => e.type === "completion")).toBe(true);
  });
});

describe("Scenario comparison", () => {
  it("builds grant + rebate scenario", () => {
    const scenario = buildScenario("Grant + Rebate", "GRANT_PLUS_REBATE", 35000, baseSources());
    expect(scenario.estimatedIncentives).toBeGreaterThan(0);
    expect(scenario.sourceIds.length).toBeGreaterThan(0);
  });

  it("compares scenarios with insights", () => {
    const scenarios = DEFAULT_SCENARIOS.map((type) =>
      buildScenario(type, type, 35000, baseSources())
    );
    const { insights } = compareScenarios(scenarios);
    expect(insights.length).toBeGreaterThan(0);
  });

  it("cash purchase uses only owner funds", () => {
    const scenario = buildScenario("Cash", "CASH_PURCHASE", 35000, baseSources());
    expect(scenario.estimatedIncentives).toBe(0);
  });
});

describe("Risk analysis", () => {
  it("reduces confidence for missing docs", () => {
    const { confidenceScore, risks } = analyzeRisks({
      sources: [{ name: "Grant", sourceType: "GRANT", valueStatus: "ESTIMATED" }],
      documents: [
        { docType: "TAX_DOCUMENTS", isRequired: true, isCompleted: false },
        { docType: "QUOTES", isRequired: true, isCompleted: false },
      ],
      remainingGap: 10000,
      hasIncompatiblePair: false,
      compatibilityUnknowns: 0,
    });
    expect(risks.some((r) => r.type === "documentation")).toBe(true);
    expect(confidenceScore).toBeLessThan(80);
  });

  it("flags incompatible pairs", () => {
    const { risks } = analyzeRisks({
      sources: [],
      documents: [],
      remainingGap: 0,
      hasIncompatiblePair: true,
      compatibilityUnknowns: 0,
    });
    expect(risks.some((r) => r.type === "overlap")).toBe(true);
  });
});

describe("Document generation", () => {
  it("generates base document checklist", () => {
    const docs = generateDocumentChecklist([]);
    expect(docs.some((d) => d.docType === "QUOTES")).toBe(true);
  });

  it("adds grant documents for grant sources", () => {
    const docs = generateDocumentChecklist(["GRANT"]);
    expect(docs.some((d) => d.docType === "BUSINESS_REGISTRATION")).toBe(true);
  });

  it("adds energy documents for solar projects", () => {
    const docs = generateDocumentChecklist(["REBATE"], "SOLAR");
    expect(docs.some((d) => d.docType === "PERMITS")).toBe(true);
  });
});

describe("Roadmap generation", () => {
  it("generates default roadmap steps", () => {
    const steps = generateRoadmap(["GRANT", "REBATE", "LOW_INTEREST_LOAN"]);
    expect(steps.length).toBeGreaterThanOrEqual(6);
    expect(steps[0].title).toContain("Quotes");
  });

  it("omits grant step when no grants", () => {
    const steps = generateRoadmap(["OWNER_INVESTMENT"]);
    expect(steps.every((s) => !s.title.includes("Grant"))).toBe(true);
  });
});

describe("Report exports", () => {
  it("generates CSV report", () => {
    const stack = buildFundingStack(35000, baseSources());
    const gap = calculateGapAnalysis({
      projectBudget: 35000,
      sources: baseSources().map((s) => ({ amount: s.amount, valueStatus: s.valueStatus })),
    });
    const report = buildReportData({
      generatedAt: new Date().toISOString(),
      projectName: "Solar Upgrade",
      projectType: "ENERGY_EFFICIENCY",
      gap,
      stack,
      scenarios: [],
      compatibilityChecks: [],
    });
    const csv = toCSV(report);
    expect(csv).toContain("LootFinder Funding Stack Report");
    expect(csv).toContain("GAP ANALYSIS");
    expect(csv).toContain("Solar Upgrade");
  });
});

describe("Portfolio integration labels", () => {
  it("distinguishes value statuses in gap labels", () => {
    const gap = calculateGapAnalysis({
      projectBudget: 10000,
      sources: [{ amount: 5000, valueStatus: "CONFIRMED" }],
    });
    expect(gap.labels.confirmedFunding).toBe("confirmed");
    expect(gap.labels.remainingGap).toBe("projection");
  });
});
