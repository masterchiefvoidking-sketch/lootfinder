import type { BudgetLineInput, BudgetSummary } from "./types";
import type { BudgetLineCategory } from "@/generated/prisma/client";

export function calculateBudgetSummary(lines: BudgetLineInput[]): BudgetSummary {
  const sum = (cat: BudgetLineCategory, field: "estimatedAmount" | "confirmedAmount") =>
    lines.filter((l) => l.category === cat).reduce((s, l) => s + (l[field] ?? 0), 0);

  const estimatedCosts = sum("ESTIMATED_COST", "estimatedAmount");
  const confirmedCosts = sum("CONFIRMED_COST", "confirmedAmount");
  const quotes = sum("QUOTE", "estimatedAmount");
  const deposits = sum("DEPOSIT", "confirmedAmount");
  const financing = sum("FINANCING", "estimatedAmount");
  const grants = sum("GRANT", "estimatedAmount");
  const rebates = sum("REBATE", "estimatedAmount");
  const taxCredits = sum("TAX_CREDIT", "estimatedAmount");
  const outOfPocket = sum("OUT_OF_POCKET", "estimatedAmount");
  const contingency = sum("CONTINGENCY", "estimatedAmount");

  const totalEstimated =
    estimatedCosts + quotes + financing + grants + rebates + taxCredits + outOfPocket + contingency;
  const totalConfirmed = confirmedCosts + deposits + sum("GRANT", "confirmedAmount") + sum("REBATE", "confirmedAmount");

  return {
    estimatedCosts,
    confirmedCosts,
    quotes,
    deposits,
    financing,
    grants,
    rebates,
    taxCredits,
    outOfPocket,
    contingency,
    totalEstimated,
    totalConfirmed,
    variance: totalEstimated - totalConfirmed,
  };
}

export function defaultBudgetLines(projectBudget: number): BudgetLineInput[] {
  return [
    { category: "ESTIMATED_COST", title: "Total Project Cost", estimatedAmount: projectBudget },
    { category: "CONTINGENCY", title: "Contingency Reserve (10%)", estimatedAmount: Math.round(projectBudget * 0.1) },
    { category: "OUT_OF_POCKET", title: "Expected Out-of-Pocket", estimatedAmount: 0 },
  ];
}

export function fundingProgress(
  estimatedBudget: number,
  confirmedFunding: number,
  potentialFunding: number
): number {
  if (estimatedBudget <= 0) return 0;
  return Math.min(100, Math.round(((confirmedFunding + potentialFunding * 0.5) / estimatedBudget) * 100));
}
