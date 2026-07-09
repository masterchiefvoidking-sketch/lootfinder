import type { AnalystInput, RebateAnalysis } from "../types";

export function analyzeRebate(input: AnalystInput): RebateAnalysis {
  return {
    requirements: input.eligibility.trim()
      ? [input.eligibility]
      : ["Qualifying purchase requirements not fully documented"],
    purchaseDeadline: input.deadline
      ? input.deadline.toLocaleDateString()
      : "Purchase deadline not confirmed",
    submissionDeadline: input.deadline
      ? `Likely aligned with ${input.deadline.toLocaleDateString()} — verify submission window separately`
      : "Submission deadline unknown",
    requiredDocumentation: [
      "Proof of purchase (receipt/invoice)",
      "Product serial numbers if applicable",
      ...(input.paperworkBurden >= 5 ? ["Installation certification", "Contractor documentation"] : []),
    ],
    processingTime: "Typically 4–12 weeks for rebates — not confirmed for this program",
    expectedPayout: input.estimatedValue > 0
      ? `Up to ${input.estimatedValue.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })} — verify maximum cap`
      : "Payout amount not confirmed",
    commonFailureReasons: [
      "Missing or incomplete documentation",
      "Purchase outside qualifying date range",
      "Non-qualifying product model",
      "Submission after deadline",
      "Installation not performed by certified provider (if required)",
    ],
  };
}
