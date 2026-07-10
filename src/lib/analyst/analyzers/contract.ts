import type { AnalystInput, ContractAnalysis } from "../types";

export function analyzeContract(input: AnalystInput): ContractAnalysis {
  const missing: string[] = [];
  const fees: string[] = [];
  const penalties: string[] = [];
  const reporting: string[] = [];

  if (input.upfrontCost > 0) fees.push(`Upfront cost/fee: ${input.upfrontCost}`);
  if (input.requiresUpfrontFee) fees.push("Upfront fee required before receiving value");
  if (!input.attachments?.length) missing.push("No contract documents attached for review");

  if (input.hasHiddenSubscription) {
    penalties.push("Hidden subscription terms flagged — review auto-renewal clauses");
  }
  if (input.predatoryApr) penalties.push("Predatory APR indicators — review interest and penalty clauses");
  if (input.paperworkBurden >= 6) reporting.push("Ongoing reporting obligations likely based on paperwork burden");

  return {
    lengthOfCommitment: input.hasLongContract
      ? "Long contract flagged — review commitment period"
      : input.contractBurden >= 6
        ? "Moderate-to-long commitment possible — contract burden is elevated"
        : "Contract length not confirmed in available data",
    automaticRenewal: input.hasHiddenSubscription
      ? "Auto-renewal risk flagged — verify cancellation process"
      : "Auto-renewal terms not confirmed",
    cancellationTerms: "Cancellation terms not documented — review contract before signing",
    personalGuarantee: input.requiresPersonalGuarantee
      ? "Personal guarantee may be required"
      : "Personal guarantee status not confirmed",
    collateralRequirements: input.requiresPersonalGuarantee
      ? "Collateral or guarantee may be required"
      : "Collateral requirements not confirmed",
    interestRates: input.predatoryApr
      ? "Predatory APR flagged — do not proceed without full rate disclosure"
      : "Interest rates not disclosed in available data",
    fees,
    reportingObligations: reporting.length ? reporting : ["Reporting obligations not confirmed"],
    penalties,
    missingInformation: missing.length
      ? missing
      : ["Full contract text should be reviewed — this is not legal advice"],
    disclaimer:
      "This highlights areas to review based on available metadata. It does not replace legal review of actual contract documents.",
  };
}
