import type { AttributionChain } from "./types";

export function buildAttributionChain(data: {
  opportunityId: string;
  opportunityTitle: string;
  amount: number;
  status: AttributionChain["status"];
  sourceName: string | null;
  category: string;
  submissionDate?: Date | null;
  approvalDate?: Date | null;
  paymentDate?: Date | null;
  evidenceCount: number;
  type: AttributionChain["type"];
}): AttributionChain {
  return {
    opportunityId: data.opportunityId,
    opportunityTitle: data.opportunityTitle,
    amount: data.amount,
    status: data.status,
    sourceName: data.sourceName,
    category: data.category,
    submissionDate: data.submissionDate ?? null,
    approvalDate: data.approvalDate ?? null,
    paymentDate: data.paymentDate ?? null,
    evidenceCount: data.evidenceCount,
    type: data.type,
  };
}

export function formatAttributionPath(chain: AttributionChain): string[] {
  const steps = [
    `$${chain.amount.toLocaleString()} ${chain.type} (${chain.status.toLowerCase()})`,
    chain.sourceName ? `Source: ${chain.sourceName}` : "Source: unknown",
    `Opportunity: ${chain.opportunityTitle}`,
  ];
  if (chain.submissionDate) steps.push(`Submitted: ${chain.submissionDate.toLocaleDateString()}`);
  if (chain.approvalDate) steps.push(`Approved: ${chain.approvalDate.toLocaleDateString()}`);
  if (chain.paymentDate) steps.push(`Payment: ${chain.paymentDate.toLocaleDateString()}`);
  if (chain.evidenceCount > 0) steps.push(`Evidence: ${chain.evidenceCount} attachment(s)`);
  return steps;
}
