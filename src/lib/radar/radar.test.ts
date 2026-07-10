import { describe, it, expect } from "vitest";
import {
  detectChanges,
  classifyChangeMagnitude,
  snapshotFromOpportunity,
  isSignificantChange,
} from "./change-detector";
import { generateDeltaReport, generateDiffs, diffTypeForField, highlightDiffFields } from "./diff";
import { prioritizeAlert, rankAlerts, shouldSuppressDuplicate } from "./prioritizer";
import { calculateTrend, detectSeasonalPattern, forecastTrend } from "./trends";
import { generateDigest, shouldDeliverDigest } from "./digest";
import { evaluateRule, evaluateAllRules } from "./rules";
import { isQuietHours, shouldDeliverAlert } from "./quiet-hours";
import { DEFAULT_WATCHLISTS, DEFAULT_RADAR_RULES, CHANGE_SEVERITY_ORDER } from "./types";

const baseSnapshot = {
  title: "SBA Grant",
  estimatedValue: 25000,
  deadline: "2026-08-01T00:00:00.000Z",
  eligibility: "Small businesses",
  summary: "Apply online",
  riskLevel: "LOW",
  paperworkBurden: 5,
  category: "GRANTS",
  requirements: "Apply online",
};

describe("Change Detection", () => {
  it("detects funding increase as critical/important", () => {
    const after = { ...baseSnapshot, estimatedValue: 40000 };
    const changes = detectChanges(baseSnapshot, after);
    expect(changes.length).toBeGreaterThan(0);
    expect(changes[0]?.field).toBe("estimatedValue");
    expect(changes[0]?.changeAmount).toBe(15000);
    expect(["CRITICAL", "IMPORTANT"]).toContain(changes[0]?.severity);
  });

  it("ignores insignificant value changes", () => {
    const severity = classifyChangeMagnitude("estimatedValue", 25000, 25100);
    expect(severity).toBe("MINOR");
  });

  it("detects deadline changes", () => {
    const after = { ...baseSnapshot, deadline: "2026-09-01T00:00:00.000Z" };
    const changes = detectChanges(baseSnapshot, after);
    expect(changes.some((c) => c.field === "deadline")).toBe(true);
  });

  it("detects eligibility changes", () => {
    const after = { ...baseSnapshot, eligibility: "Small businesses in Texas only" };
    const changes = detectChanges(baseSnapshot, after);
    expect(changes.some((c) => c.changeType === "ELIGIBILITY_CHANGED")).toBe(true);
  });

  it("detects risk level changes", () => {
    const after = { ...baseSnapshot, riskLevel: "HIGH" };
    const changes = detectChanges(baseSnapshot, after);
    expect(changes.some((c) => c.changeType === "RISK_INCREASED")).toBe(true);
  });

  it("filters insignificant changes", () => {
    expect(isSignificantChange("CRITICAL")).toBe(true);
    expect(isSignificantChange("MINOR")).toBe(false);
    expect(isSignificantChange("IGNORE")).toBe(false);
  });

  it("creates snapshot from opportunity", () => {
    const snap = snapshotFromOpportunity({
      title: "Test",
      estimatedValue: 1000,
      deadline: new Date("2026-01-01"),
      category: "GRANTS",
    });
    expect(snap.title).toBe("Test");
    expect(snap.estimatedValue).toBe(1000);
  });
});

describe("Diff Generation", () => {
  it("generates delta report with formatted change", () => {
    const delta = generateDeltaReport({
      changeType: "FUNDING_CHANGED",
      severity: "IMPORTANT",
      field: "estimatedValue",
      label: "Grant Amount",
      beforeValue: "25000",
      afterValue: "40000",
      changeAmount: 15000,
      impact: "Higher estimated value",
      recommendation: "Review immediately",
    });
    expect(delta.yesterday).toBe("25000");
    expect(delta.today).toBe("40000");
    expect(delta.change).toContain("+");
    expect(delta.recommendation).toBe("Review immediately");
  });

  it("classifies diff types", () => {
    expect(diffTypeForField("estimatedValue", "100", "200")).toBe("funding_increase");
    expect(diffTypeForField("estimatedValue", "200", "100")).toBe("funding_decrease");
    expect(diffTypeForField("eligibility", "a", "b")).toBe("eligibility_change");
  });

  it("highlights added, removed, and modified diffs", () => {
    const deltas = generateDiffs([
      {
        changeType: "FUNDING_CHANGED",
        severity: "IMPORTANT",
        field: "estimatedValue",
        label: "Amount",
        beforeValue: "100",
        afterValue: "200",
        impact: "Higher",
        recommendation: "Review",
      },
    ]);
    const highlighted = highlightDiffFields(deltas);
    expect(highlighted.modified.length).toBe(1);
  });
});

describe("Alert Prioritization", () => {
  it("prioritizes high-value urgent alerts", () => {
    const urgent = prioritizeAlert({
      lootScore: 90,
      profileMatch: 85,
      estimatedValue: 50000,
      deadlineDays: 2,
      confidence: 90,
      projectRelevance: 70,
      sourceTrust: 95,
      historicalSuccess: 60,
      estimatedEffortHours: 3,
      goalRelevance: 80,
      changeSeverity: "CRITICAL",
    });
    const low = prioritizeAlert({
      lootScore: 40,
      profileMatch: 30,
      estimatedValue: 500,
      deadlineDays: 60,
      confidence: 50,
      projectRelevance: 10,
      sourceTrust: 50,
      historicalSuccess: 30,
      estimatedEffortHours: 10,
      goalRelevance: 20,
      changeSeverity: "MINOR",
    });
    expect(urgent.score).toBeGreaterThan(low.score);
    expect(urgent.recommendation).toContain("Review");
  });

  it("ranks alerts by severity then score", () => {
    const ranked = rankAlerts([
      { priorityScore: 50, severity: "USEFUL" as const },
      { priorityScore: 90, severity: "CRITICAL" as const },
      { priorityScore: 70, severity: "IMPORTANT" as const },
    ]);
    expect(ranked[0]?.severity).toBe("CRITICAL");
  });

  it("suppresses duplicate alerts", () => {
    expect(shouldSuppressDuplicate("Same Title", ["Same Title", "Other"])).toBe(true);
    expect(shouldSuppressDuplicate("New Title", ["Old Title"])).toBe(false);
  });
});

describe("Trend Detection", () => {
  it("calculates increasing trend", () => {
    const points = Array.from({ length: 6 }, (_, i) => ({
      date: new Date(2026, 0, i + 1),
      value: 1000 + i * 500,
    }));
    const trend = calculateTrend(points, "funding", "GRANTS");
    expect(trend?.direction).toBe("INCREASING");
    expect(trend?.observationType).toBe("HISTORICAL");
  });

  it("detects seasonal patterns with enough data", () => {
    const points = Array.from({ length: 24 }, (_, i) => ({
      date: new Date(2025, i % 12, 1),
      value: (i % 12) === 5 ? 5000 : 1000,
    }));
    const seasonal = detectSeasonalPattern(points, "REBATES");
    expect(seasonal?.direction).toBe("SEASONAL");
  });

  it("labels forecasts distinctly", () => {
    const historical = calculateTrend(
      [{ date: new Date(), value: 100 }, { date: new Date(), value: 200 }],
      "funding",
      "GRANTS",
    )!;
    const forecast = forecastTrend(historical);
    expect(forecast.observationType).toBe("FORECAST");
    expect(forecast.title).toContain("Forecast");
  });
});

describe("Digest Generation", () => {
  it("generates daily summary digest", () => {
    const digest = generateDigest("DAILY_SUMMARY", [
      { title: "Grant increased", severity: "CRITICAL", recommendation: "Review now", priorityScore: 90 },
      { title: "Minor update", severity: "MINOR", recommendation: "Later", priorityScore: 30 },
    ]);
    expect(digest.title).toBe("Daily Summary");
    expect(digest.events.length).toBeGreaterThan(0);
    expect(digest.summary).toContain("high-priority");
  });

  it("limits immediate digest to critical items", () => {
    const digest = generateDigest("IMMEDIATE", [
      { title: "Critical", severity: "CRITICAL", recommendation: "Now", priorityScore: 95 },
      { title: "Minor", severity: "MINOR", recommendation: "Later", priorityScore: 20 },
    ]);
    expect(digest.events.every((e) => ["CRITICAL", "IMPORTANT"].includes(e.severity))).toBe(true);
  });

  it("respects digest delivery schedule", () => {
    const recent = new Date(Date.now() - 1000 * 60 * 60);
    expect(shouldDeliverDigest("DAILY_SUMMARY", recent)).toBe(false);
    expect(shouldDeliverDigest("DAILY_SUMMARY", null)).toBe(true);
  });
});

describe("Radar Rules", () => {
  it("enforces minimum value rule", () => {
    const result = evaluateRule(DEFAULT_RADAR_RULES[0]!, { estimatedValue: 3000 });
    expect(result.passes).toBe(false);
    const pass = evaluateRule(DEFAULT_RADAR_RULES[0]!, { estimatedValue: 10000 });
    expect(pass.passes).toBe(true);
  });

  it("enforces verified-only rule", () => {
    const rule = DEFAULT_RADAR_RULES[3]!;
    expect(evaluateRule(rule, { estimatedValue: 10000, isVerified: false, category: "GRANTS" }).passes).toBe(false);
    expect(evaluateRule(rule, { estimatedValue: 10000, isVerified: true, category: "GRANTS" }).passes).toBe(true);
  });

  it("evaluates all rules together", () => {
    const result = evaluateAllRules(DEFAULT_RADAR_RULES, {
      estimatedValue: 10000,
      isVerified: true,
      category: "GRANTS",
      keywords: ["business grant"],
    });
    expect(result.passes).toBe(true);
  });
});

describe("Quiet Hours", () => {
  it("detects quiet hours at night", () => {
    const night = new Date("2026-07-10T23:00:00");
    expect(isQuietHours({ mode: "OFF", startHour: 22, endHour: 7, emergencyOnly: false }, night)).toBe(false);
    expect(isQuietHours({ mode: "CUSTOM", startHour: 22, endHour: 7, emergencyOnly: false }, night)).toBe(true);
  });

  it("allows critical alerts during emergency-only mode", () => {
    const config = { mode: "EMERGENCY_ONLY" as const, startHour: 22, endHour: 7, emergencyOnly: true };
    expect(shouldDeliverAlert(config, "CRITICAL")).toBe(true);
    expect(shouldDeliverAlert(config, "MINOR")).toBe(false);
  });

  it("blocks non-critical during vacation mode", () => {
    const config = { mode: "VACATION" as const, startHour: 0, endHour: 0, emergencyOnly: false };
    expect(shouldDeliverAlert(config, "IMPORTANT")).toBe(false);
  });
});

describe("Default Configuration", () => {
  it("provides default watchlists", () => {
    expect(DEFAULT_WATCHLISTS.length).toBeGreaterThanOrEqual(8);
    expect(DEFAULT_WATCHLISTS.some((w) => w.name === "Business Grants")).toBe(true);
  });

  it("provides default radar rules", () => {
    expect(DEFAULT_RADAR_RULES.length).toBeGreaterThanOrEqual(5);
  });

  it("orders severities correctly", () => {
    expect(CHANGE_SEVERITY_ORDER.CRITICAL).toBeLessThan(CHANGE_SEVERITY_ORDER.IMPORTANT);
    expect(CHANGE_SEVERITY_ORDER.IGNORE).toBeGreaterThan(CHANGE_SEVERITY_ORDER.MINOR);
  });
});

describe("Performance — large datasets", () => {
  it("detects changes across 1000 snapshot pairs quickly", () => {
    const before = baseSnapshot;
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      detectChanges(before, { ...before, estimatedValue: 25000 + i * 100 });
    }
    expect(performance.now() - start).toBeLessThan(500);
  });

  it("prioritizes 5000 alerts quickly", () => {
    const alerts = Array.from({ length: 5000 }, (_, i) => ({
      priorityScore: Math.floor(Math.random() * 100),
      severity: (["CRITICAL", "IMPORTANT", "USEFUL", "MINOR"] as const)[i % 4],
    }));
    const start = performance.now();
    const ranked = rankAlerts(alerts);
    expect(ranked[0]!.priorityScore).toBeGreaterThanOrEqual(ranked[ranked.length - 1]!.priorityScore);
    expect(performance.now() - start).toBeLessThan(200);
  });
});
