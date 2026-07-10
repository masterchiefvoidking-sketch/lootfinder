import type { ProjectOpportunityLinkStatus } from "@/generated/prisma/client";

export function canTransitionOpportunityLink(
  from: ProjectOpportunityLinkStatus,
  to: ProjectOpportunityLinkStatus
): boolean {
  if (to === "REJECTED") return from !== "COMPLETED";
  const flow: ProjectOpportunityLinkStatus[] = [
    "SUGGESTED",
    "ADDED",
    "APPLIED",
    "APPROVED",
    "COMPLETED",
  ];
  const fromIdx = flow.indexOf(from);
  const toIdx = flow.indexOf(to);
  if (fromIdx === -1 || toIdx === -1) return false;
  return toIdx >= fromIdx;
}

export function contributedValueForStatus(
  status: ProjectOpportunityLinkStatus,
  estimatedValue: number
): number {
  switch (status) {
    case "COMPLETED":
    case "APPROVED":
      return estimatedValue;
    case "APPLIED":
      return estimatedValue * 0.5;
    default:
      return 0;
  }
}

export function opportunityPipelineSummary(
  links: { status: ProjectOpportunityLinkStatus }[]
): Record<ProjectOpportunityLinkStatus, number> {
  const counts: Record<string, number> = {};
  for (const link of links) {
    counts[link.status] = (counts[link.status] ?? 0) + 1;
  }
  return counts as Record<ProjectOpportunityLinkStatus, number>;
}
