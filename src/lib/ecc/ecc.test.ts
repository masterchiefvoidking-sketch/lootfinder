import { describe, it, expect } from "vitest";
import {
  computePriorityScore,
  rankByPriority,
  generateDailyBrief,
  generateWeeklyReport,
  summarizeBrief,
  aggregateTimeline,
  filterTimeline,
  groupTimelineByDate,
  rankRisks,
  countRisksBySeverity,
  buildFinancialSnapshot,
  searchExecutive,
  mergeWidgetLayout,
  updateWidgetVisibility,
  reorderWidgets,
  formatReportAsMarkdown,
  formatReportAsCsv,
  DEFAULT_WIDGETS,
  type BriefItem,
  type TimelineEvent,
  type SearchResult,
  type RiskItem,
} from "@/lib/ecc";

describe("Priority Engine", () => {
  it("computes priority score with explainable factors", () => {
    const result = computePriorityScore({
      opportunityId: "opp-1",
      lootScore: 85,
      deadlineDays: 2,
      estimatedValue: 25000,
      profileFit: 90,
      projectRelevance: 70,
      historicalSuccess: 60,
      confidence: 80,
      estimatedEffortHours: 5,
    });
    expect(result.totalScore).toBeGreaterThan(50);
    expect(result.factors).toHaveLength(8);
    expect(result.summary.length).toBeGreaterThan(0);
    expect(result.version).toBeDefined();
    expect(result.factors.every((f) => f.explanation.length > 0)).toBe(true);
  });

  it("ranks higher urgency deadlines higher", () => {
    const urgent = computePriorityScore({
      opportunityId: "a",
      lootScore: 70,
      deadlineDays: 1,
      estimatedValue: 5000,
      profileFit: 50,
      projectRelevance: 20,
      historicalSuccess: 50,
      confidence: 70,
      estimatedEffortHours: 2,
    });
    const relaxed = computePriorityScore({
      opportunityId: "b",
      lootScore: 70,
      deadlineDays: 60,
      estimatedValue: 5000,
      profileFit: 50,
      projectRelevance: 20,
      historicalSuccess: 50,
      confidence: 70,
      estimatedEffortHours: 2,
    });
    expect(urgent.totalScore).toBeGreaterThan(relaxed.totalScore);
  });

  it("ranks items by priority score", () => {
    const ranked = rankByPriority([
      { totalScore: 50, id: "a" },
      { totalScore: 90, id: "b" },
      { totalScore: 70, id: "c" },
    ]);
    expect(ranked[0]?.totalScore).toBe(90);
    expect(ranked[2]?.totalScore).toBe(50);
  });
});

describe("Daily Briefing", () => {
  const briefItem = (type: string, title: string): BriefItem => ({
    type,
    title,
    reason: "Test reason",
    priority: "MEDIUM",
  });

  it("generates daily brief with all sections", () => {
    const brief = generateDailyBrief({
      newOpportunities: [briefItem("new_opportunity", "New Grant")],
      deadlineChanges: [briefItem("deadline", "Expiring Rebate")],
      applicationsNeedingAttention: [],
      priceDrops: [],
      fundingUpdates: [],
      projectMilestones: [],
      documentExpirations: [],
      automationAlerts: [],
      suggestedPriorities: [briefItem("priority", "Top Priority")],
      estimatedPotentialValue: 10000,
      estimatedTimeRequired: 120,
    });
    expect(brief.items.length).toBeGreaterThan(0);
    expect(brief.estimatedPotentialValue).toBe(10000);
    expect(brief.suggestedPriorities).toContain("Top Priority");
  });

  it("summarizes brief concisely", () => {
    const brief = generateDailyBrief({
      newOpportunities: [briefItem("new_opportunity", "Grant A"), briefItem("new_opportunity", "Grant B")],
      deadlineChanges: [],
      applicationsNeedingAttention: [briefItem("application", "SBA App")],
      priceDrops: [],
      fundingUpdates: [],
      projectMilestones: [],
      documentExpirations: [],
      automationAlerts: [],
      suggestedPriorities: [briefItem("priority", "Submit SBA")],
      estimatedPotentialValue: 50000,
      estimatedTimeRequired: 60,
    });
    const summary = summarizeBrief(brief);
    expect(summary).toContain("new opportunities");
    expect(summary).toContain("Top priority");
  });

  it("handles empty brief", () => {
    const brief = generateDailyBrief({
      newOpportunities: [],
      deadlineChanges: [],
      applicationsNeedingAttention: [],
      priceDrops: [],
      fundingUpdates: [],
      projectMilestones: [],
      documentExpirations: [],
      automationAlerts: [],
      suggestedPriorities: [],
      estimatedPotentialValue: 0,
      estimatedTimeRequired: 0,
    });
    expect(summarizeBrief(brief)).toContain("All clear");
  });
});

describe("Weekly Report", () => {
  it("generates weekly executive report", () => {
    const report = generateWeeklyReport({
      newOpportunitiesDiscovered: 15,
      applicationsSubmitted: 3,
      applicationsApproved: 1,
      applicationsDenied: 1,
      moneySaved: 2500,
      moneyEarned: 10000,
      projectsAdvanced: 2,
      topSources: [{ name: "SBA.gov", count: 5 }],
      topCategories: [{ name: "GRANTS", count: 8 }],
      automationActivity: 42,
      goalsAchieved: 1,
      upcomingPriorities: ["Submit grant application"],
    });
    expect(report.newOpportunities).toBe(15);
    expect(report.moneyEarned).toBe(10000);
    expect(report.topSources[0]?.name).toBe("SBA.gov");
    expect(report.period).toContain("—");
  });
});

describe("Timeline", () => {
  const events: TimelineEvent[] = [
    { id: "1", title: "App submitted", date: new Date("2026-07-10"), category: "application" },
    { id: "2", title: "Project updated", date: new Date("2026-07-09"), category: "project" },
    { id: "3", title: "Purchase made", date: new Date("2026-07-08"), category: "marketplace" },
  ];

  it("aggregates timeline in reverse chronological order", () => {
    const sorted = aggregateTimeline(events);
    expect(sorted[0]?.id).toBe("1");
    expect(sorted[2]?.id).toBe("3");
  });

  it("filters timeline by category", () => {
    const filtered = filterTimeline(events, "project");
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.category).toBe("project");
  });

  it("groups timeline by date", () => {
    const groups = groupTimelineByDate(events);
    expect(groups.size).toBe(3);
    expect(groups.get("2026-07-10")?.[0]?.title).toBe("App submitted");
  });
});

describe("Risk Center", () => {
  const risks: RiskItem[] = [
    { id: "1", title: "Missed deadline", severity: "CRITICAL", category: "deadline", suggestedAction: "Act now" },
    { id: "2", title: "Expired doc", severity: "HIGH", category: "document", suggestedAction: "Renew" },
    { id: "3", title: "Inactive rule", severity: "LOW", category: "automation", suggestedAction: "Enable" },
  ];

  it("ranks risks by severity", () => {
    const ranked = rankRisks(risks);
    expect(ranked[0]?.severity).toBe("CRITICAL");
    expect(ranked[2]?.severity).toBe("LOW");
  });

  it("counts risks by severity", () => {
    const counts = countRisksBySeverity(risks);
    expect(counts.CRITICAL).toBe(1);
    expect(counts.HIGH).toBe(1);
    expect(counts.LOW).toBe(1);
  });
});

describe("Financial Snapshot", () => {
  it("separates confirmed from estimated values", () => {
    const snapshot = buildFinancialSnapshot({
      confirmedValue: 15000,
      estimatedPipelineValue: 50000,
      moneySaved: 3000,
      moneyEarned: 12000,
      assetsAcquired: 5,
      fundingSecured: 10000,
      totalHoursInvested: 40,
      activeFundingRequests: 2,
      estimatedOutstandingValue: 35000,
    });
    expect(snapshot.confirmedValue).toBe(15000);
    expect(snapshot.estimatedPipelineValue).toBe(50000);
    expect(snapshot.roi).toBeGreaterThan(0);
    expect(snapshot.returnPerHour).toBeGreaterThan(0);
  });

  it("handles zero investment gracefully", () => {
    const snapshot = buildFinancialSnapshot({
      confirmedValue: 0,
      estimatedPipelineValue: 0,
      moneySaved: 0,
      moneyEarned: 0,
      assetsAcquired: 0,
      fundingSecured: 0,
      totalHoursInvested: 0,
      activeFundingRequests: 0,
      estimatedOutstandingValue: 0,
    });
    expect(snapshot.roi).toBe(0);
    expect(snapshot.returnPerHour).toBe(0);
  });
});

describe("Executive Search", () => {
  const corpus: SearchResult[] = [
    { type: "opportunity", id: "1", title: "SBA Microloan", subtitle: "LOANS", href: "/opportunities/1" },
    { type: "project", id: "2", title: "HVAC Upgrade", subtitle: "HVAC", href: "/projects/2" },
    { type: "document", id: "3", title: "Tax Return 2025", subtitle: "TAX", href: "/vault" },
  ];

  it("searches across corpus by title", () => {
    const results = searchExecutive("SBA", corpus);
    expect(results).toHaveLength(1);
    expect(results[0]?.title).toContain("SBA");
  });

  it("returns empty for no match", () => {
    expect(searchExecutive("nonexistent", corpus)).toHaveLength(0);
  });

  it("returns limited results for empty query", () => {
    const results = searchExecutive("", corpus, 2);
    expect(results).toHaveLength(2);
  });
});

describe("Widget Layout", () => {
  it("provides 12 default widgets", () => {
    expect(DEFAULT_WIDGETS).toHaveLength(12);
    expect(DEFAULT_WIDGETS.every((w) => w.isVisible)).toBe(true);
  });

  it("merges saved layout with defaults", () => {
    const saved = DEFAULT_WIDGETS.slice(0, 3).map((w) => ({ ...w, isVisible: false }));
    const merged = mergeWidgetLayout(saved);
    expect(merged.length).toBeGreaterThanOrEqual(12);
    const hidden = merged.filter((w) => !w.isVisible);
    expect(hidden.length).toBeGreaterThan(0);
  });

  it("updates widget visibility", () => {
    const updated = updateWidgetVisibility(DEFAULT_WIDGETS, "LEGENDARY_LOOT", false);
    const widget = updated.find((w) => w.widgetType === "LEGENDARY_LOOT");
    expect(widget?.isVisible).toBe(false);
  });

  it("reorders widgets", () => {
    const reordered = reorderWidgets(DEFAULT_WIDGETS, 0, 2);
    expect(reordered[2]?.widgetType).toBe(DEFAULT_WIDGETS[0]?.widgetType);
    expect(reordered[0]?.sortOrder).toBe(0);
  });
});

describe("Report Generation", () => {
  it("formats report as markdown", () => {
    const md = formatReportAsMarkdown("Test Report", [
      { heading: "Summary", body: "All good" },
      { heading: "Details", body: "More info" },
    ]);
    expect(md).toContain("# Test Report");
    expect(md).toContain("## Summary");
    expect(md).toContain("All good");
  });

  it("formats report as CSV", () => {
    const csv = formatReportAsCsv([
      { title: "Risk A", severity: "HIGH" },
      { title: "Risk B", severity: "LOW" },
    ]);
    expect(csv).toContain("title,severity");
    expect(csv).toContain("Risk A,HIGH");
  });

  it("handles empty CSV", () => {
    expect(formatReportAsCsv([])).toBe("");
  });
});

describe("Performance — large datasets", () => {
  it("ranks 1000 priority scores quickly", () => {
    const items = Array.from({ length: 1000 }, (_, i) => ({
      opportunityId: `opp-${i}`,
      totalScore: Math.floor(Math.random() * 100),
      factors: [],
      summary: "",
    }));
    const start = performance.now();
    const ranked = rankByPriority(items);
    const elapsed = performance.now() - start;
    expect(ranked[0]!.totalScore).toBeGreaterThanOrEqual(ranked[999]!.totalScore);
    expect(elapsed).toBeLessThan(100);
  });

  it("searches 5000-item corpus quickly", () => {
    const corpus: SearchResult[] = Array.from({ length: 5000 }, (_, i) => ({
      type: "opportunity",
      id: String(i),
      title: i % 10 === 0 ? `Grant Program ${i}` : `Opportunity ${i}`,
      subtitle: "GRANTS",
      href: `/opportunities/${i}`,
    }));
    const start = performance.now();
    const results = searchExecutive("Grant", corpus, 20);
    const elapsed = performance.now() - start;
    expect(results.length).toBeLessThanOrEqual(20);
    expect(elapsed).toBeLessThan(200);
  });
});
