import { describe, it, expect } from "vitest";
import { generateReports } from "@/lib/services/reports";
import { SEED_USER_ID } from "@/lib/auth/constants";

describe("generateReports", () => {
  it("returns report structure with required fields", async () => {
    const reports = await generateReports(SEED_USER_ID);
    expect(reports).toHaveProperty("applicationsSubmitted");
    expect(reports).toHaveProperty("moneyWon");
    expect(reports).toHaveProperty("avgScore");
    expect(reports).toHaveProperty("successRate");
    expect(reports).toHaveProperty("categoryPerformance");
    expect(reports).toHaveProperty("sourcePerformance");
    expect(reports).toHaveProperty("monthlySummary");
    expect(reports).toHaveProperty("yearlySummary");
    expect(Array.isArray(reports.categoryPerformance)).toBe(true);
  });
});
