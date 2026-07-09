import type { AnalystInput, LoanAnalysis } from "../types";

export function analyzeLoan(input: AnalystInput): LoanAnalysis {
  const missing: string[] = [];
  if (!input.eligibility.trim()) missing.push("Borrower eligibility requirements");
  if (input.predatoryApr) missing.push("Clear APR disclosure — predatory terms flagged");
  if (!input.sourceUrl) missing.push("Official lender terms and rate sheet");

  return {
    loanType: input.category === "BUSINESS_FUNDING" ? "Business funding" : "Loan / credit product",
    estimatedBorrowingCost:
      input.predatoryApr
        ? "Unknown — predatory APR indicators present; verify rates directly"
        : input.upfrontCost > 0
          ? `Upfront costs of ${input.upfrontCost} noted; total borrowing cost not confirmed`
          : "Not disclosed in available data — request full rate disclosure",
    fees: input.requiresUpfrontFee
      ? [`Upfront fee of ${input.upfrontCost} required — verify legitimacy`]
      : input.upfrontCost > 0
        ? [`Fees noted: ${input.upfrontCost}`]
        : ["Fee structure not confirmed"],
    repaymentStructure: "Not specified — review loan agreement for term, amortization, and prepayment",
    collateralRequirements: input.requiresPersonalGuarantee
      ? "Personal guarantee may be required — flagged in opportunity data"
      : "Collateral requirements not confirmed",
    creditConsiderations: [
      "Credit impact not confirmed — ask about hard vs soft pull",
      input.predatoryApr ? "Predatory APR indicators — exercise extreme caution" : "Review APR and total cost of borrowing",
    ],
    businessRequirements: input.eligibility.trim()
      ? [input.eligibility.slice(0, 200)]
      : ["Business eligibility requirements not documented"],
    advantages: input.isOfficialSource
      ? ["Backed by official or verified source indicators"]
      : ["Potential access to capital if terms are favorable"],
    disadvantages: [
      ...(input.requiresPersonalGuarantee ? ["Personal guarantee risk"] : []),
      ...(input.hasLongContract ? ["Long contract commitment"] : []),
      ...(input.predatoryApr ? ["Predatory APR risk flagged"] : []),
      "Total cost of borrowing not fully confirmed",
    ],
    missingInformation: missing.length ? missing : ["Full loan terms should be verified before applying"],
  };
}
