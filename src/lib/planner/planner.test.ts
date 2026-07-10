import { describe, it, expect } from "vitest";
import { calculateBudgetSummary, defaultBudgetLines, fundingProgress } from "./budget";
import { canTransitionTask, sortTasks, taskCompletionRate, outstandingTaskCount, defaultTasksForProjectType } from "./tasks";
import { buildProjectTimeline, timelineCompletionRate, upcomingDeadlines, defaultMilestones, milestoneDatesFromTarget } from "./timeline";
import { analyzeProjectRisks, openRiskCount } from "./risks";
import { calculateProgress, estimatedFinancialImpact } from "./progress";
import { generateReport, reportToCSV } from "./reports";
import { canTransitionOpportunityLink, contributedValueForStatus, opportunityPipelineSummary } from "./opportunities";

describe("Project creation defaults", () => {
  it("generates default budget lines", () => {
    const lines = defaultBudgetLines(50000);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.some((l) => l.category === "CONTINGENCY")).toBe(true);
  });

  it("generates default tasks by project type", () => {
    const business = defaultTasksForProjectType("BUSINESS_STARTUP");
    expect(business.some((t) => t.title.includes("business plan"))).toBe(true);
    const home = defaultTasksForProjectType("HOME_RENOVATION");
    expect(home.some((t) => t.title.includes("permit"))).toBe(true);
  });

  it("generates default milestones", () => {
    const milestones = defaultMilestones("HOME_RENOVATION");
    expect(milestones.some((m) => m.milestoneType === "PERMIT")).toBe(true);
    const dated = milestoneDatesFromTarget(milestones);
    expect(dated[0].targetDate).toBeInstanceOf(Date);
  });
});

describe("Budget calculations", () => {
  it("calculates budget summary with estimated vs confirmed", () => {
    const summary = calculateBudgetSummary([
      { category: "ESTIMATED_COST", title: "Total", estimatedAmount: 100000 },
      { category: "GRANT", title: "SBA Grant", estimatedAmount: 25000, confirmedAmount: 10000 },
      { category: "REBATE", title: "Utility Rebate", estimatedAmount: 3000 },
      { category: "CONTINGENCY", title: "Reserve", estimatedAmount: 10000 },
    ]);
    expect(summary.totalEstimated).toBeGreaterThan(100000);
    expect(summary.grants).toBe(25000);
    expect(summary.variance).toBe(summary.totalEstimated - summary.totalConfirmed);
  });

  it("calculates funding progress", () => {
    expect(fundingProgress(100000, 50000, 30000)).toBeGreaterThan(50);
    expect(fundingProgress(0, 0, 0)).toBe(0);
  });
});

describe("Opportunity linking", () => {
  it("validates status transitions", () => {
    expect(canTransitionOpportunityLink("SUGGESTED", "ADDED")).toBe(true);
    expect(canTransitionOpportunityLink("COMPLETED", "APPLIED")).toBe(false);
    expect(canTransitionOpportunityLink("ADDED", "REJECTED")).toBe(true);
  });

  it("calculates contributed value by status", () => {
    expect(contributedValueForStatus("APPROVED", 10000)).toBe(10000);
    expect(contributedValueForStatus("APPLIED", 10000)).toBe(5000);
    expect(contributedValueForStatus("SUGGESTED", 10000)).toBe(0);
  });

  it("summarizes opportunity pipeline", () => {
    const summary = opportunityPipelineSummary([
      { status: "ADDED" },
      { status: "ADDED" },
      { status: "APPLIED" },
    ]);
    expect(summary.ADDED).toBe(2);
    expect(summary.APPLIED).toBe(1);
  });
});

describe("Task workflows", () => {
  const tasks = [
    { id: "1", title: "Urgent task", status: "IN_PROGRESS" as const, priority: "URGENT" as const, dueDate: new Date(Date.now() - 86400000) },
    { id: "2", title: "Normal task", status: "NOT_STARTED" as const, priority: "MEDIUM" as const, dueDate: new Date(Date.now() + 86400000 * 7) },
    { id: "3", title: "Done", status: "COMPLETED" as const, priority: "LOW" as const, dueDate: null },
  ];

  it("validates task transitions", () => {
    expect(canTransitionTask("NOT_STARTED", "IN_PROGRESS")).toBe(true);
    expect(canTransitionTask("COMPLETED", "IN_PROGRESS")).toBe(false);
    expect(canTransitionTask("IN_PROGRESS", "BLOCKED")).toBe(true);
  });

  it("sorts tasks by priority and due date", () => {
    const sorted = sortTasks(tasks);
    expect(sorted[0].id).toBe("1");
    expect(sorted[sorted.length - 1].id).toBe("3");
  });

  it("calculates task completion", () => {
    expect(taskCompletionRate(tasks)).toBe(33);
    expect(outstandingTaskCount(tasks)).toBe(2);
  });
});

describe("Timeline generation", () => {
  it("builds timeline with status", () => {
    const timeline = buildProjectTimeline([
      { id: "1", title: "Past event", date: new Date(Date.now() - 86400000), type: "APPLICATION", isCompleted: false },
      { id: "2", title: "Done", date: new Date(), type: "COMPLETION", isCompleted: true },
    ]);
    expect(timeline.find((t) => t.id === "1")?.status).toBe("overdue");
    expect(timeline.find((t) => t.id === "2")?.status).toBe("completed");
  });

  it("filters upcoming deadlines", () => {
    const timeline = buildProjectTimeline([
      { id: "1", title: "Soon", date: new Date(Date.now() + 86400000 * 3), type: "FUNDING" },
      { id: "2", title: "Past", date: new Date(Date.now() - 86400000), type: "APPLICATION", isCompleted: false },
    ]);
    const upcoming = upcomingDeadlines(timeline);
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0].title).toBe("Soon");
  });

  it("calculates timeline completion", () => {
    const timeline = buildProjectTimeline([
      { id: "1", title: "A", date: new Date(), type: "FUNDING", isCompleted: true },
      { id: "2", title: "B", date: new Date(), type: "PURCHASE", isCompleted: false },
    ]);
    expect(timelineCompletionRate(timeline)).toBe(50);
  });
});

describe("Risk tracking", () => {
  it("auto-detects project risks", () => {
    const risks = analyzeProjectRisks({
      budgetVariance: 20000,
      estimatedBudget: 100000,
      overdueTasks: 2,
      missingDocuments: 3,
      unfundedGap: 40000,
      overdueMilestones: 1,
      pendingOpportunities: 2,
    });
    expect(risks.length).toBeGreaterThan(3);
    expect(risks.some((r) => r.riskType === "budget_overrun")).toBe(true);
    expect(risks.some((r) => r.riskType === "funding_uncertainty")).toBe(true);
  });

  it("counts open risks", () => {
    expect(openRiskCount([
      { id: "1", title: "A", isResolved: false },
      { id: "2", title: "B", isResolved: true },
    ])).toBe(1);
  });
});

describe("Progress calculations", () => {
  it("calculates overall project health", () => {
    const progress = calculateProgress({
      budget: calculateBudgetSummary([{ category: "ESTIMATED_COST", title: "Total", estimatedAmount: 100000, confirmedAmount: 80000 }]),
      estimatedBudget: 100000,
      confirmedFunding: 60000,
      potentialFunding: 20000,
      tasks: [
        { id: "1", title: "A", status: "COMPLETED", priority: "HIGH", dueDate: null },
        { id: "2", title: "B", status: "NOT_STARTED", priority: "MEDIUM", dueDate: null },
      ],
      documentsTotal: 4,
      documentsCompleted: 2,
      timeline: buildProjectTimeline([{ id: "1", title: "M", date: new Date(), type: "FUNDING", isCompleted: true }]),
      opportunities: [{ status: "APPROVED" }, { status: "ADDED" }],
    });
    expect(progress.overallHealth).toBeGreaterThan(0);
    expect(progress.healthLabel).toBeTruthy();
    expect(progress.taskCompletion).toBe(50);
  });

  it("estimates financial impact", () => {
    const impact = estimatedFinancialImpact({
      confirmedFunding: 50000,
      potentialFunding: 20000,
      contributedOpportunityValue: 5000,
      estimatedROI: 10000,
    });
    expect(impact).toBeGreaterThan(60000);
  });
});

describe("Reporting", () => {
  it("generates budget report", () => {
    const report = generateReport("BUDGET", {
      projectName: "Test Project",
      budget: calculateBudgetSummary([{ category: "ESTIMATED_COST", title: "Total", estimatedAmount: 50000 }]),
      progress: calculateProgress({
        budget: calculateBudgetSummary([]),
        estimatedBudget: 50000,
        confirmedFunding: 0,
        potentialFunding: 0,
        tasks: [],
        documentsTotal: 0,
        documentsCompleted: 0,
        timeline: [],
        opportunities: [],
      }),
      timeline: [],
      risks: [],
      tasks: [],
      opportunities: [],
      fundingSources: [],
    });
    expect(report.title).toContain("Budget Report");
    expect(report.sections.length).toBeGreaterThan(0);
  });

  it("exports report to CSV", () => {
    const report = generateReport("SUMMARY", {
      projectName: "Demo",
      budget: calculateBudgetSummary([]),
      progress: calculateProgress({
        budget: calculateBudgetSummary([]),
        estimatedBudget: 0,
        confirmedFunding: 0,
        potentialFunding: 0,
        tasks: [],
        documentsTotal: 0,
        documentsCompleted: 0,
        timeline: [],
        opportunities: [],
      }),
      timeline: [],
      risks: [],
      tasks: [],
      opportunities: [],
      fundingSources: [],
    });
    const csv = reportToCSV(report);
    expect(csv).toContain("Demo");
    expect(csv).toContain("Health Overview");
  });
});
