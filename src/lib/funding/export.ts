import type { GapAnalysis, FundingStackResult, ScenarioComparison } from "./types";
import { PROJECT_TYPE_LABELS, FUNDING_SOURCE_LABELS, VALUE_STATUS_LABELS, COMPATIBILITY_LABELS } from "./types";

export interface FundingReportData {
  generatedAt: string;
  projectName: string;
  projectType: string;
  gap: GapAnalysis;
  stack: FundingStackResult;
  scenarios: ScenarioComparison[];
  compatibilityChecks: { sourceA: string; sourceB: string; result: string; reason: string }[];
}

export function buildReportData(data: FundingReportData): FundingReportData {
  return { ...data, generatedAt: new Date().toISOString() };
}

export function toCSV(data: FundingReportData): string {
  const lines = [
    "LootFinder Funding Stack Report",
    `Generated,${data.generatedAt}`,
    `Project,${data.projectName}`,
    `Type,${PROJECT_TYPE_LABELS[data.projectType as keyof typeof PROJECT_TYPE_LABELS] ?? data.projectType}`,
    "",
    "GAP ANALYSIS",
    `Project Budget,${data.gap.projectBudget}`,
    `Confirmed Funding,${data.gap.confirmedFunding}`,
    `Potential Funding,${data.gap.potentialFunding}`,
    `Remaining Gap,${data.gap.remainingGap}`,
    `Est. Monthly Financing,${data.gap.estimatedMonthlyFinancing}`,
    `Est. Cash Needed,${data.gap.estimatedCashNeeded}`,
    "",
    "FUNDING STACK",
    "Order,Source,Type,Amount,Status,Compatibility",
  ];

  for (const item of data.stack.items) {
    lines.push(
      `${item.sortOrder + 1},"${item.name}",${FUNDING_SOURCE_LABELS[item.sourceType]},${item.amount},${VALUE_STATUS_LABELS[item.valueStatus]},${COMPATIBILITY_LABELS[item.compatibility]}`
    );
  }

  lines.push("", `Equipment Cost,${data.stack.equipmentCost}`);
  lines.push(`Total Incentives,${data.stack.totalIncentives}`);
  lines.push(`Est. Out-of-Pocket,${data.stack.estimatedOutOfPocket}`);
  lines.push(`Confidence,${data.stack.confidenceScore}%`);

  lines.push("", "SCENARIOS", "Name,Monthly Cost,Cash Required,Incentives,Project Cost");
  for (const s of data.scenarios) {
    lines.push(`"${s.name}",${s.estimatedMonthlyCost},${s.estimatedCashRequired},${s.estimatedIncentives},${s.estimatedProjectCost}`);
  }

  lines.push("", "COMPATIBILITY CHECKS", "Source A,Source B,Result,Reason");
  for (const c of data.compatibilityChecks) {
    lines.push(`"${c.sourceA}","${c.sourceB}",${c.result},"${c.reason}"`);
  }

  return lines.join("\n");
}

export function toSummaryText(data: FundingReportData): string {
  return [
    "LootFinder Funding Summary",
    `Generated: ${data.generatedAt}`,
    `Project: ${data.projectName}`,
    "",
    "BUDGET",
    `  Total Budget: $${data.gap.projectBudget.toLocaleString()}`,
    `  Confirmed Funding: $${data.gap.confirmedFunding.toLocaleString()}`,
    `  Potential Funding: $${data.gap.potentialFunding.toLocaleString()} (estimated)`,
    `  Remaining Gap: $${data.gap.remainingGap.toLocaleString()} (projection)`,
    "",
    "RECOMMENDED STACK",
    ...data.stack.items.map((i) => `  ${i.name}: $${i.amount.toLocaleString()} (${VALUE_STATUS_LABELS[i.valueStatus]}, ${COMPATIBILITY_LABELS[i.compatibility]})`),
    `  Est. Out-of-Pocket: $${data.stack.estimatedOutOfPocket.toLocaleString()}`,
    "",
    "Note: Verify all program rules before combining funding sources.",
  ].join("\n");
}
