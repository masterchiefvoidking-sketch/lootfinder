import { describe, it, expect } from "vitest";
import {
  calculateROI,
  sumByStatus,
  calculateReturnPerHour,
} from "./roi";
import { aggregateTimeline } from "./timeline";
import { checkAchievements } from "./achievements";
import { computeWealthGoalProgress, DEFAULT_WEALTH_GOALS } from "./goals";
import { buildAttributionChain, formatAttributionPath } from "./attribution";
import { estimateOpportunityCost } from "./opportunity-cost";
import { rankOpportunities, rankSourcesByValue, rankCategoriesByValue } from "./rankings";
import { toCSV, toTaxReadySummary, buildExportData, incomeRow, savingsRow } from "./export";
import type { ROIMetrics } from "./types";

const baseMetrics = (): ROIMetrics => ({
  estimatedRoi: 100,
  confirmedRoi: 50,
  estimatedSavings: 500,
  confirmedSavings: 300,
  moneyEarned: 2000,
  moneyEarnedConfirmed: 1500,
  moneySaved: 800,
  moneySavedConfirmed: 300,
  moneyInvested: 100,
  hoursInvested: 20,
  applicationsSubmitted: 10,
  applicationsWon: 4,
  approvalRate: 40,
  averageOpportunityValue: 500,
  averageTimePerOpportunity: 2,
  returnPerHour: 90,
  lifetimeValue: 2800,
  lifetimeValueConfirmed: 1800,
});

describe("ROI calculations", () => {
  it("sums amounts by status", () => {
    const records = [
      { amount: 100, status: "ESTIMATED" as const },
      { amount: 200, status: "CONFIRMED" as const },
      { amount: 50, status: "EXPECTED" as const },
    ];
    expect(sumByStatus(records)).toBe(350);
    expect(sumByStatus(records, "CONFIRMED")).toBe(200);
  });

  it("calculates estimated and confirmed ROI", () => {
    const earned = [
      { amount: 1000, status: "CONFIRMED" as const },
      { amount: 500, status: "ESTIMATED" as const },
    ];
    const saved = [{ amount: 300, status: "CONFIRMED" as const }];
    const metrics = calculateROI(earned, saved, 200, 10, { submitted: 5, won: 2, lost: 3 });

    expect(metrics.moneyEarned).toBe(1500);
    expect(metrics.moneyEarnedConfirmed).toBe(1000);
    expect(metrics.moneySavedConfirmed).toBe(300);
    expect(metrics.lifetimeValueConfirmed).toBe(1100);
    expect(metrics.approvalRate).toBe(40);
    expect(metrics.returnPerHour).toBe(90);
  });

  it("handles zero investment with positive value", () => {
    const metrics = calculateROI(
      [{ amount: 500, status: "CONFIRMED" }],
      [],
      0,
      5,
      { submitted: 1, won: 1, lost: 0 }
    );
    expect(metrics.confirmedRoi).toBe(0);
    expect(metrics.returnPerHour).toBe(100);
  });

  it("calculates return per hour", () => {
    expect(calculateReturnPerHour(1000, 10)).toBe(100);
    expect(calculateReturnPerHour(500, 0)).toBe(0);
  });
});

describe("Timeline aggregation", () => {
  it("aggregates events into monthly buckets", () => {
    const events = [
      { date: new Date("2025-01-15"), amount: 500, status: "CONFIRMED" as const, type: "earned" as const },
      { date: new Date("2025-01-20"), amount: 200, status: "ESTIMATED" as const, type: "saved" as const },
      { date: new Date("2025-02-10"), amount: 1000, status: "CONFIRMED" as const, type: "earned" as const },
    ];
    const buckets = aggregateTimeline(events, "MONTHLY");

    expect(buckets.length).toBeGreaterThanOrEqual(2);
    const jan = buckets.find((b) => b.period.includes("Jan"));
    expect(jan?.moneyEarned).toBe(500);
    expect(jan?.moneySaved).toBe(200);
  });

  it("returns empty array for no events", () => {
    expect(aggregateTimeline([], "MONTHLY")).toEqual([]);
  });

  it("produces lifetime bucket", () => {
    const events = [
      { date: new Date("2024-06-01"), amount: 100, status: "CONFIRMED" as const, type: "claimed" as const },
    ];
    const buckets = aggregateTimeline(events, "LIFETIME");
    expect(buckets).toHaveLength(1);
    expect(buckets[0].valueClaimed).toBe(100);
  });
});

describe("Evidence linking / attribution", () => {
  it("builds attribution chain with all fields", () => {
    const chain = buildAttributionChain({
      opportunityId: "opp-1",
      opportunityTitle: "Utility Rebate",
      amount: 600,
      status: "CONFIRMED",
      sourceName: "Energy Star",
      category: "ENERGY_REBATE",
      submissionDate: new Date("2025-01-01"),
      approvalDate: new Date("2025-02-01"),
      paymentDate: new Date("2025-03-01"),
      evidenceCount: 2,
      type: "savings",
    });

    expect(chain.amount).toBe(600);
    expect(chain.evidenceCount).toBe(2);
    const path = formatAttributionPath(chain);
    expect(path.some((s) => s.includes("Energy Star"))).toBe(true);
    expect(path.some((s) => s.includes("Evidence: 2"))).toBe(true);
  });
});

describe("Asset tracking via goals", () => {
  it("tracks equipment acquisition goal", () => {
    const goal = {
      id: "g1",
      goalType: "ACQUIRE_EQUIPMENT" as const,
      title: "Acquire equipment",
      targetValue: 3,
      currentValue: 0,
      isActive: true,
    };
    const progress = computeWealthGoalProgress(goal, {
      moneySavedConfirmed: 0,
      moneyEarnedConfirmed: 0,
      grantsWon: 0,
      applicationsCompleted: 0,
      assetsAcquired: 2,
      utilitySavings: 0,
    });
    expect(progress.currentValue).toBe(2);
    expect(progress.percent).toBe(67);
  });
});

describe("Goal progress", () => {
  it("computes save amount progress", () => {
    const goal = {
      id: "g1",
      goalType: "SAVE_AMOUNT" as const,
      title: "Save $5,000",
      targetValue: 5000,
      currentValue: 0,
      isActive: true,
    };
    const progress = computeWealthGoalProgress(goal, {
      moneySavedConfirmed: 2500,
      moneyEarnedConfirmed: 0,
      grantsWon: 0,
      applicationsCompleted: 0,
      assetsAcquired: 0,
      utilitySavings: 0,
    });
    expect(progress.percent).toBe(50);
  });

  it("caps progress at 100%", () => {
    const goal = {
      id: "g2",
      goalType: "RECEIVE_GRANT" as const,
      title: "Receive one grant",
      targetValue: 1,
      currentValue: 0,
      isActive: true,
    };
    const progress = computeWealthGoalProgress(goal, {
      moneySavedConfirmed: 0,
      moneyEarnedConfirmed: 0,
      grantsWon: 3,
      applicationsCompleted: 0,
      assetsAcquired: 0,
      utilitySavings: 0,
    });
    expect(progress.percent).toBe(100);
  });

  it("has default wealth goals defined", () => {
    expect(DEFAULT_WEALTH_GOALS.length).toBeGreaterThanOrEqual(3);
  });
});

describe("Achievements", () => {
  it("unlocks first $100 saved", () => {
    const metrics = { ...baseMetrics(), moneySavedConfirmed: 150 };
    const unlocks = checkAchievements(metrics, [], {});
    expect(unlocks.some((u) => u.type === "FIRST_100_SAVED")).toBe(true);
  });

  it("does not re-unlock existing achievements", () => {
    const metrics = { ...baseMetrics(), moneySavedConfirmed: 200 };
    const unlocks = checkAchievements(metrics, ["FIRST_100_SAVED"], {});
    expect(unlocks.some((u) => u.type === "FIRST_100_SAVED")).toBe(false);
  });

  it("unlocks grant won achievement", () => {
    const unlocks = checkAchievements(baseMetrics(), [], { grantWon: true });
    expect(unlocks.some((u) => u.type === "FIRST_GRANT_WON")).toBe(true);
  });
});

describe("Opportunity cost estimates", () => {
  it("labels estimates with disclaimer", () => {
    const estimate = estimateOpportunityCost([
      { estimatedValue: 1000, timeInvestedMinutes: 60, status: "INTERESTED", deadlineMissed: true },
      { estimatedValue: 500, timeInvestedMinutes: 30, status: "LOST", deadlineMissed: false },
    ]);
    expect(estimate.label).toBe("estimate");
    expect(estimate.disclaimer).toContain("not factual");
    expect(estimate.potentialValueLost).toBe(1500);
    expect(estimate.deadlinesMissed).toBe(1);
  });
});

describe("Opportunity performance rankings", () => {
  const opps = [
    { id: "1", title: "Big Grant", estimatedValue: 10000, confirmedValue: 8000, hoursInvested: 20, effortLevel: "HIGH", roi: 400, category: "GRANTS", sourceName: "Gov" },
    { id: "2", title: "Small Rebate", estimatedValue: 500, confirmedValue: 500, hoursInvested: 1, effortLevel: "LOW", roi: 500, category: "REBATES", sourceName: "Energy" },
  ];

  it("ranks highest value", () => {
    const ranks = rankOpportunities(opps);
    expect(ranks.highestValue[0].title).toBe("Big Grant");
  });

  it("ranks highest ROI", () => {
    const ranks = rankOpportunities(opps);
    expect(ranks.highestRoi[0].value).toBeGreaterThanOrEqual(400);
  });

  it("ranks sources by confirmed value", () => {
    const sources = rankSourcesByValue([
      { sourceId: "a", name: "Gov", value: 10000, confirmed: 8000 },
      { sourceId: "b", name: "Energy", value: 500, confirmed: 500 },
    ]);
    expect(sources[0].title).toBe("Gov");
  });

  it("ranks categories by confirmed value", () => {
    const cats = rankCategoriesByValue([
      { category: "GRANTS", value: 10000, confirmed: 8000 },
      { category: "REBATES", value: 500, confirmed: 500 },
    ]);
    expect(cats[0].id).toBe("GRANTS");
  });
});

describe("Export generation", () => {
  const exportData = buildExportData({
    generatedAt: "2025-01-01T00:00:00.000Z",
    profileName: "Personal",
    metrics: baseMetrics(),
    income: [incomeRow("GRANT", 1000, "CONFIRMED", new Date("2025-01-15"), "Federal Grant")],
    savings: [savingsRow("ENERGY_REBATE", 300, "CONFIRMED", new Date("2025-02-01"), "EV Credit")],
    assets: [{ name: "Drill Set", type: "TOOLS", marketValue: 400, savings: 200, status: "CONFIRMED" }],
    attribution: [],
    timeline: [],
  });

  it("generates CSV with summary and records", () => {
    const csv = toCSV(exportData);
    expect(csv).toContain("LootFinder Wealth Report");
    expect(csv).toContain("Lifetime Value (Confirmed)");
    expect(csv).toContain("Federal Grant");
    expect(csv).toContain("Drill Set");
  });

  it("generates tax-ready summary with confirmed only", () => {
    const tax = toTaxReadySummary(exportData);
    expect(tax).toContain("Tax-Ready Summary");
    expect(tax).toContain("CONFIRMED");
    expect(tax).toContain("tax professional");
  });
});

describe("Multi-profile reporting context", () => {
  it("distinguishes estimated vs confirmed in ROI metrics", () => {
    const metrics = calculateROI(
      [
        { amount: 1000, status: "ESTIMATED" },
        { amount: 500, status: "CONFIRMED" },
      ],
      [{ amount: 200, status: "CONFIRMED" }],
      0,
      5,
      { submitted: 2, won: 1, lost: 1 }
    );
    expect(metrics.lifetimeValueConfirmed).toBe(700);
    expect(metrics.moneyEarnedConfirmed).toBe(500);
    expect(metrics.lifetimeValue).toBeGreaterThanOrEqual(metrics.lifetimeValueConfirmed);
  });
});
