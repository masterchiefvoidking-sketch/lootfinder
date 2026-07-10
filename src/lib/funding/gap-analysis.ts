import type { GapAnalysis } from "./types";
import type { FundingValueStatus } from "./types";

export interface GapInput {
  projectBudget: number;
  sources: { amount: number; valueStatus: FundingValueStatus }[];
  loanAmount?: number;
  loanTermMonths?: number;
  interestRate?: number;
}

export function calculateGapAnalysis(input: GapInput): GapAnalysis {
  const confirmedFunding = input.sources
    .filter((s) => s.valueStatus === "CONFIRMED")
    .reduce((sum, s) => sum + s.amount, 0);

  const potentialFunding = input.sources
    .filter((s) => s.valueStatus !== "CONFIRMED")
    .reduce((sum, s) => sum + s.amount, 0);

  const totalAvailable = confirmedFunding + potentialFunding;
  const remainingGap = Math.max(0, input.projectBudget - totalAvailable);

  const loanAmount = input.loanAmount ?? remainingGap;
  const termMonths = input.loanTermMonths ?? 60;
  const rate = (input.interestRate ?? 0.06) / 12;
  const estimatedMonthlyFinancing =
    loanAmount > 0 && rate > 0
      ? Math.round((loanAmount * rate * Math.pow(1 + rate, termMonths)) / (Math.pow(1 + rate, termMonths) - 1))
      : loanAmount > 0
        ? Math.round(loanAmount / termMonths)
        : 0;

  const estimatedCashNeeded = Math.max(0, input.projectBudget - confirmedFunding);

  return {
    projectBudget: input.projectBudget,
    confirmedFunding: Math.round(confirmedFunding),
    potentialFunding: Math.round(potentialFunding),
    remainingGap: Math.round(remainingGap),
    estimatedMonthlyFinancing,
    estimatedCashNeeded: Math.round(estimatedCashNeeded),
    labels: {
      projectBudget: "confirmed",
      confirmedFunding: "confirmed",
      potentialFunding: "estimated",
      remainingGap: "projection",
      estimatedMonthlyFinancing: "projection",
      estimatedCashNeeded: "projection",
    },
  };
}
