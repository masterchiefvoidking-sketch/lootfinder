import { describe, it, expect } from "vitest";
import {
  dollarsToMinor,
  minorToDollars,
  ZERO_MINOR,
  aggregateFinancialValues,
  calculateCanonicalRoi,
  calculateReturnPerHour,
  projectIncomeRecord,
  projectSavingsRecord,
  projectFundingSource,
  projectOpportunityEstimate,
  projectMarketplaceEstimate,
  reconcileFinancialRecords,
  canTransition,
  FINANCIAL_TRUTH_VERSION,
  type FinancialValue,
} from "./index";

function income(amount: number, status: "ESTIMATED" | "CONFIRMED" = "CONFIRMED") {
  return projectIncomeRecord({
    id: `inc-${amount}-${status}`,
    profileId: "p1",
    opportunityId: null,
    category: "GRANT",
    amount,
    status,
    paymentDate: new Date(),
    createdAt: new Date(),
  });
}

function savings(amount: number, status: "ESTIMATED" | "CONFIRMED" = "CONFIRMED") {
  return projectSavingsRecord({
    id: `sav-${amount}`,
    profileId: "p1",
    opportunityId: null,
    category: "COUPON",
    amount,
    status,
    redeemedAt: new Date(),
    createdAt: new Date(),
  });
}

describe("canonical financial engine", () => {
  it("uses minor units for money", () => {
    expect(dollarsToMinor(10.5)).toBe(BigInt(1050));
    expect(minorToDollars(BigInt(1050))).toBe(10.5);
  });

  it("separates confirmed from estimated totals", () => {
    const values = [income(5000, "CONFIRMED"), income(25000, "ESTIMATED")];
    const summary = aggregateFinancialValues(values, 10);
    expect(summary.confirmedMoneyReceived).toBe(dollarsToMinor(5000));
    expect(summary.estimatedPotentialValue).toBe(dollarsToMinor(25000));
    expect(summary.version).toBe(FINANCIAL_TRUTH_VERSION);
  });

  it("calculates confirmed ROI without fake denominator", () => {
    const values = [income(1000, "CONFIRMED"), savings(200, "CONFIRMED")];
    const roi = calculateCanonicalRoi(values, "confirmed");
    expect(roi.status).toBe("NO_CONFIRMED_INVESTMENT");
    expect(roi.percent).toBeNull();
  });

  it("calculates ROI with investment", () => {
    const values: FinancialValue[] = [
      income(2000, "CONFIRMED"),
      {
        ...income(500, "CONFIRMED"),
        valueType: "APPLICATION_COST",
        countsAsBenefit: false,
        countsAsCost: true,
        sourceId: "cost-1",
      },
    ];
    const roi = calculateCanonicalRoi(values, "confirmed");
    expect(roi.percent).toBeGreaterThan(0);
  });

  it("returns null return per hour when no hours", () => {
    const r = calculateReturnPerHour([income(1000)], 0, "confirmed");
    expect(r.status).toBe("NO_HOURS_RECORDED");
    expect(r.amountMinorPerHour).toBeNull();
  });

  it("does not count loan proceeds as earned benefit", () => {
    const loan = projectFundingSource({
      id: "loan-1",
      projectId: "proj-1",
      opportunityId: null,
      sourceType: "LOW_INTEREST_LOAN",
      name: "SBA Loan",
      amount: 50000,
      valueStatus: "CONFIRMED",
    });
    const issues = reconcileFinancialRecords(loan);
    expect(issues.some((i) => i.code === "LOAN_AS_EARNED")).toBe(false);
    expect(loan[0]!.countsAsBenefit).toBe(false);
    expect(loan[0]!.countsAsLiability).toBe(true);
  });

  it("treats opportunity estimate as estimated not confirmed", () => {
    const est = projectOpportunityEstimate({
      id: "opp-1",
      userId: "u1",
      estimatedValue: 25000,
      upfrontCost: 0,
      deadline: null,
    });
    expect(est[0]!.state).toBe("ESTIMATED");
    const summary = aggregateFinancialValues(est, 0);
    expect(summary.confirmedNetBenefit).toBe(ZERO_MINOR);
  });

  it("marketplace estimate is not confirmed savings", () => {
    const m = projectMarketplaceEstimate({
      id: "listing-1",
      askingPrice: 500,
      estimatedValue: 1000,
    });
    expect(m[0]!.state).toBe("ESTIMATED");
    expect(m[0]!.label).toContain("Estimated");
  });

  it("validates state transitions", () => {
    expect(canTransition("ESTIMATED", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "ESTIMATED")).toBe(false);
  });
});

describe("financial performance", () => {
  it("aggregates 100,000 projected values within acceptable time", () => {
    const values: FinancialValue[] = Array.from({ length: 100_000 }, (_, i) =>
      projectIncomeRecord({
        id: `perf-${i}`,
        profileId: "p1",
        opportunityId: null,
        category: "GRANT",
        amount: 100 + (i % 50),
        status: i % 3 === 0 ? "CONFIRMED" : "ESTIMATED",
        paymentDate: new Date(),
        createdAt: new Date(),
      }),
    );
    const start = performance.now();
    const summary = aggregateFinancialValues(values, 1000);
    const elapsed = performance.now() - start;
    expect(summary.sourceCount).toBe(100_000);
    expect(elapsed).toBeLessThan(5000);
  });
});
