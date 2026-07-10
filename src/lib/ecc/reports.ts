import type { ExecutiveReportType } from "@/generated/prisma/client";

export const REPORT_TYPE_LABELS: Record<ExecutiveReportType, string> = {
  DAILY_BRIEF: "Daily Brief",
  WEEKLY_BRIEF: "Weekly Brief",
  MONTHLY_SUMMARY: "Monthly Executive Summary",
  PROJECT_SUMMARY: "Project Summary",
  FUNDING_SUMMARY: "Funding Summary",
  OPPORTUNITY_SUMMARY: "Opportunity Summary",
  MARKETPLACE_SUMMARY: "Marketplace Summary",
  RISK_SUMMARY: "Risk Summary",
  AUTOMATION_SUMMARY: "Automation Summary",
  PORTFOLIO_SUMMARY: "Portfolio Summary",
};

export const EXPORT_FORMATS = ["pdf", "excel", "csv", "markdown"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export function formatReportAsMarkdown(
  title: string,
  sections: Array<{ heading: string; body: string }>,
): string {
  const lines = [`# ${title}`, "", `Generated: ${new Date().toISOString()}`, ""];
  for (const section of sections) {
    lines.push(`## ${section.heading}`, "", section.body, "");
  }
  return lines.join("\n");
}

export function formatReportAsCsv(rows: Array<Record<string, string | number>>): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]!);
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => String(row[h] ?? "")).join(","));
  }
  return lines.join("\n");
}
