import type { ScenarioComparison, ScenarioType } from "./types";
import type { FundingSourceInput } from "./types";
import { buildFundingStack } from "./stack-builder";
import { calculateGapAnalysis } from "./gap-analysis";

export function buildScenario(
  name: string,
  scenarioType: ScenarioType,
  equipmentCost: number,
  allSources: FundingSourceInput[],
  options: { loanTermMonths?: number; interestRate?: number } = {}
): ScenarioComparison {
  let filtered: FundingSourceInput[];

  switch (scenarioType) {
    case "NO_LOAN":
      filtered = allSources.filter(
        (s) => !["LOW_INTEREST_LOAN", "TRADITIONAL_FINANCING"].includes(s.sourceType)
      );
      break;
    case "GRANT_PLUS_LOAN":
      filtered = allSources.filter((s) =>
        ["GRANT", "LOW_INTEREST_LOAN", "FORGIVABLE_LOAN", "OWNER_INVESTMENT", "SAVINGS"].includes(s.sourceType)
      );
      break;
    case "GRANT_PLUS_REBATE":
      filtered = allSources.filter((s) =>
        ["GRANT", "REBATE", "TAX_CREDIT", "UTILITY_INCENTIVE", "MANUFACTURER_INCENTIVE", "OWNER_INVESTMENT", "SAVINGS"].includes(s.sourceType)
      );
      break;
    case "CASH_PURCHASE":
      filtered = allSources.filter((s) =>
        ["OWNER_INVESTMENT", "SAVINGS"].includes(s.sourceType)
      );
      break;
    case "BUSINESS_FINANCING":
      filtered = allSources.filter((s) =>
        ["LOW_INTEREST_LOAN", "TRADITIONAL_FINANCING", "BUSINESS_PROGRAM", "FORGIVABLE_LOAN", "OWNER_INVESTMENT"].includes(s.sourceType)
      );
      break;
    case "HYBRID_FUNDING":
    default:
      filtered = allSources;
      break;
  }

  const stack = buildFundingStack(equipmentCost, filtered);
  const gap = calculateGapAnalysis({
    projectBudget: equipmentCost,
    sources: filtered.map((s) => ({ amount: s.amount, valueStatus: s.valueStatus })),
    loanAmount: stack.estimatedOutOfPocket,
    loanTermMonths: options.loanTermMonths,
    interestRate: options.interestRate,
  });

  const maxDeadline = filtered
    .map((s) => s.applicationDeadline)
    .filter(Boolean)
    .sort((a, b) => b!.getTime() - a!.getTime())[0];

  const minPayment = filtered
    .map((s) => s.expectedPaymentDate)
    .filter(Boolean)
    .sort((a, b) => a!.getTime() - b!.getTime())[0];

  let timelineDays: number | null = null;
  if (maxDeadline && minPayment) {
    timelineDays = Math.ceil((minPayment.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  }

  return {
    name,
    scenarioType,
    estimatedMonthlyCost: gap.estimatedMonthlyFinancing,
    estimatedCashRequired: gap.estimatedCashNeeded,
    estimatedIncentives: stack.totalIncentives,
    estimatedProjectCost: equipmentCost,
    estimatedTimelineDays: timelineDays,
    sourceIds: filtered.map((s) => s.id),
  };
}

export function compareScenarios(scenarios: ScenarioComparison[]): {
  scenarios: ScenarioComparison[];
  insights: string[];
} {
  if (scenarios.length < 2) {
    return { scenarios, insights: ["Add more scenarios to compare options"] };
  }

  const insights: string[] = [];
  const lowestCash = scenarios.reduce((a, b) => (a.estimatedCashRequired < b.estimatedCashRequired ? a : b));
  const lowestMonthly = scenarios.reduce((a, b) => (a.estimatedMonthlyCost < b.estimatedMonthlyCost ? a : b));
  const mostIncentives = scenarios.reduce((a, b) => (a.estimatedIncentives > b.estimatedIncentives ? a : b));

  if (lowestCash.name !== lowestMonthly.name) {
    insights.push(`"${lowestCash.name}" requires least cash upfront; "${lowestMonthly.name}" has lowest monthly cost.`);
  }
  insights.push(`"${mostIncentives.name}" captures the most estimated incentives ($${mostIncentives.estimatedIncentives.toLocaleString()}).`);
  insights.push("Compare tradeoffs — no scenario is declared best without verifying eligibility.");

  return { scenarios, insights };
}

export const DEFAULT_SCENARIOS: ScenarioType[] = [
  "GRANT_PLUS_REBATE",
  "GRANT_PLUS_LOAN",
  "NO_LOAN",
  "CASH_PURCHASE",
  "HYBRID_FUNDING",
];
