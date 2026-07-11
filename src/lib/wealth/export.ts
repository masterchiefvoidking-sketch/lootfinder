import type { ROIMetrics, AttributionChain, TimelineBucket } from "./types";
import { VALUE_STATUS_LABELS, INCOME_CATEGORY_LABELS, SAVINGS_CATEGORY_LABELS } from "./types";

export interface ExportData {
  generatedAt: string;
  profileName?: string;
  metrics: ROIMetrics;
  income: { category: string; amount: number; status: string; date: string; opportunity?: string }[];
  savings: { category: string; amount: number; status: string; date: string; opportunity?: string }[];
  assets: { name: string; type: string; marketValue: number; savings: number; status: string }[];
  attribution: AttributionChain[];
  timeline: TimelineBucket[];
}

export function buildExportData(data: ExportData): ExportData {
  return { ...data, generatedAt: new Date().toISOString() };
}

export function toCSV(data: ExportData): string {
  const lines: string[] = [
    "LootFinder Wealth Report",
    `Generated,${data.generatedAt}`,
    data.profileName ? `Profile,${data.profileName}` : "",
    "",
    "SUMMARY",
    `Lifetime Value (Estimated),${data.metrics.lifetimeValue}`,
    `Lifetime Value (Confirmed),${data.metrics.lifetimeValueConfirmed}`,
    `Money Earned (Confirmed),${data.metrics.moneyEarnedConfirmed}`,
    `Money Saved (Confirmed),${data.metrics.moneySavedConfirmed}`,
    `Return Per Hour,${data.metrics.returnPerHour}`,
    `Approval Rate,${data.metrics.approvalRate}%`,
    "",
    "INCOME RECORDS",
    "Category,Amount,Status,Date,Opportunity",
  ];

  for (const row of data.income) {
    lines.push(`${row.category},${row.amount},${row.status},${row.date},"${row.opportunity ?? ""}"`);
  }

  lines.push("", "SAVINGS RECORDS", "Category,Amount,Status,Date,Opportunity");
  for (const row of data.savings) {
    lines.push(`${row.category},${row.amount},${row.status},${row.date},"${row.opportunity ?? ""}"`);
  }

  lines.push("", "ASSETS", "Name,Type,Market Value,Savings,Status");
  for (const row of data.assets) {
    lines.push(`"${row.name}",${row.type},${row.marketValue},${row.savings},${row.status}`);
  }

  lines.push("", "ATTRIBUTION CHAIN", "Amount,Status,Source,Opportunity,Type");
  for (const a of data.attribution) {
    lines.push(`${a.amount},${a.status},"${a.sourceName ?? ""}","${a.opportunityTitle}",${a.type}`);
  }

  return lines.filter((l) => l !== undefined).join("\n");
}

export function toTaxReadySummary(data: ExportData): string {
  const confirmedIncome = data.income.filter((i) => i.status === "CONFIRMED");
  const grantTotal = confirmedIncome
    .filter((i) => i.category.includes("GRANT") || i.category.includes("Grant"))
    .reduce((s, i) => s + i.amount, 0);

  return [
    "LootFinder Tax-Ready Summary (Confirmed Values Only)",
    `Generated: ${data.generatedAt}`,
    "",
    "CONFIRMED INCOME",
    ...confirmedIncome.map((i) => `  ${i.category}: $${i.amount} (${i.date})`),
    "",
    `Total Confirmed Grants: $${grantTotal}`,
    `Total Confirmed Income: $${data.metrics.moneyEarnedConfirmed}`,
    `Total Confirmed Savings: $${data.metrics.moneySavedConfirmed}`,
    "",
    "Note: Consult a tax professional. Only CONFIRMED values are included.",
  ].join("\n");
}

export function incomeRow(category: string, amount: number, status: string, date: Date, opportunity?: string) {
  return {
    category: INCOME_CATEGORY_LABELS[category as keyof typeof INCOME_CATEGORY_LABELS] ?? category,
    amount,
    status: VALUE_STATUS_LABELS[status as keyof typeof VALUE_STATUS_LABELS] ?? status,
    date: date.toISOString().split("T")[0],
    opportunity,
  };
}

export function savingsRow(category: string, amount: number, status: string, date: Date, opportunity?: string) {
  return {
    category: SAVINGS_CATEGORY_LABELS[category as keyof typeof SAVINGS_CATEGORY_LABELS] ?? category,
    amount,
    status: VALUE_STATUS_LABELS[status as keyof typeof VALUE_STATUS_LABELS] ?? status,
    date: date.toISOString().split("T")[0],
    opportunity,
  };
}
