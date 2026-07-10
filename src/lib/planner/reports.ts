import type { ReportContent } from "./types";
import type { ProjectReportType } from "@/generated/prisma/client";
import type { BudgetSummary } from "./types";
import type { ProgressMetrics } from "./types";
import type { TimelineEntry } from "./types";
import type { RiskRecord } from "./risks";
import type { TaskRecord } from "./tasks";

export function generateReport(
  reportType: ProjectReportType,
  data: {
    projectName: string;
    budget: BudgetSummary;
    progress: ProgressMetrics;
    timeline: TimelineEntry[];
    risks: RiskRecord[];
    tasks: TaskRecord[];
    opportunities: { title: string; status: string; value: number }[];
    fundingSources: { name: string; amount: number; status: string }[];
  }
): ReportContent {
  switch (reportType) {
    case "BUDGET":
      return {
        title: `Budget Report — ${data.projectName}`,
        sections: [
          {
            heading: "Budget Summary",
            rows: [
              { Category: "Total Estimated", Amount: data.budget.totalEstimated },
              { Category: "Total Confirmed", Amount: data.budget.totalConfirmed },
              { Category: "Variance", Amount: data.budget.variance },
              { Category: "Grants (est.)", Amount: data.budget.grants },
              { Category: "Rebates (est.)", Amount: data.budget.rebates },
              { Category: "Out-of-Pocket (est.)", Amount: data.budget.outOfPocket },
              { Category: "Contingency", Amount: data.budget.contingency },
            ],
          },
        ],
        summary: `Budget ${data.progress.budgetCompletion}% complete. Variance: $${data.budget.variance.toLocaleString()}.`,
      };

    case "FUNDING":
      return {
        title: `Funding Report — ${data.projectName}`,
        sections: [
          {
            heading: "Funding Sources",
            rows: data.fundingSources.map((f) => ({
              Source: f.name,
              Amount: f.amount,
              Status: f.status,
            })),
          },
        ],
        summary: `Funding ${data.progress.fundingCompletion}% toward goal.`,
      };

    case "OPPORTUNITY":
      return {
        title: `Opportunity Report — ${data.projectName}`,
        sections: [
          {
            heading: "Linked Opportunities",
            rows: data.opportunities.map((o) => ({
              Opportunity: o.title,
              Status: o.status,
              Value: o.value,
            })),
          },
        ],
        summary: `${data.opportunities.length} opportunities linked. ${data.progress.opportunityCompletion}% resolved.`,
      };

    case "RISK":
      return {
        title: `Risk Report — ${data.projectName}`,
        sections: [
          {
            heading: "Open Risks",
            rows: data.risks
              .filter((r) => !r.isResolved)
              .map((r) => ({
                Risk: r.title,
                Severity: r.severity ?? "MEDIUM",
                Mitigation: r.mitigation ?? "",
              })),
          },
        ],
        summary: `${data.risks.filter((r) => !r.isResolved).length} open risks.`,
      };

    case "TASK":
      return {
        title: `Task Report — ${data.projectName}`,
        sections: [
          {
            heading: "Tasks",
            rows: data.tasks.map((t) => ({
              Task: t.title,
              Status: t.status,
              Priority: t.priority,
              Due: t.dueDate?.toLocaleDateString() ?? "—",
            })),
          },
        ],
        summary: `Tasks ${data.progress.taskCompletion}% complete.`,
      };

    case "TIMELINE":
      return {
        title: `Timeline Report — ${data.projectName}`,
        sections: [
          {
            heading: "Milestones & Deadlines",
            rows: data.timeline.map((t) => ({
              Event: t.title,
              Date: t.date?.toLocaleDateString() ?? "—",
              Status: t.status,
            })),
          },
        ],
        summary: `Timeline ${data.progress.timelineCompletion}% complete.`,
      };

    default:
      return {
        title: `Project Summary — ${data.projectName}`,
        sections: [
          {
            heading: "Health Overview",
            rows: [
              { Metric: "Overall Health", Value: `${data.progress.overallHealth}% (${data.progress.healthLabel})` },
              { Metric: "Budget", Value: `${data.progress.budgetCompletion}%` },
              { Metric: "Tasks", Value: `${data.progress.taskCompletion}%` },
              { Metric: "Funding", Value: `${data.progress.fundingCompletion}%` },
              { Metric: "Documents", Value: `${data.progress.documentCompletion}%` },
              { Metric: "Timeline", Value: `${data.progress.timelineCompletion}%` },
            ],
          },
        ],
        summary: `Project health: ${data.progress.healthLabel} (${data.progress.overallHealth}%).`,
      };
  }
}

export function reportToCSV(report: ReportContent): string {
  const lines = [report.title, report.summary, ""];
  for (const section of report.sections) {
    lines.push(section.heading);
    if (section.rows.length) {
      const headers = Object.keys(section.rows[0]);
      lines.push(headers.join(","));
      for (const row of section.rows) {
        lines.push(headers.map((h) => `"${row[h]}"`).join(","));
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function reportToText(report: ReportContent): string {
  const lines = [report.title, "=".repeat(report.title.length), "", report.summary, ""];
  for (const section of report.sections) {
    lines.push(section.heading);
    lines.push("-".repeat(section.heading.length));
    for (const row of section.rows) {
      lines.push(Object.entries(row).map(([k, v]) => `${k}: ${v}`).join(" | "));
    }
    lines.push("");
  }
  return lines.join("\n");
}
