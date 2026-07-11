import type { OpportunityCostEstimate } from "./types";
import { OPPORTUNITY_COST_DISCLAIMER } from "./types";

export interface AbandonedOpportunity {
  estimatedValue: number;
  timeInvestedMinutes: number;
  status: string;
  deadlineMissed: boolean;
}

export function estimateOpportunityCost(
  abandoned: AbandonedOpportunity[]
): OpportunityCostEstimate {
  const applicationsAbandoned = abandoned.filter(
    (o) => ["INTERESTED", "RESEARCHING", "APPLYING"].includes(o.status)
  ).length;
  const deadlinesMissed = abandoned.filter((o) => o.deadlineMissed).length;
  const potentialValueLost = abandoned.reduce((s, o) => s + o.estimatedValue, 0);
  const timeOnUnsuccessful = abandoned.reduce((s, o) => s + o.timeInvestedMinutes, 0);

  return {
    applicationsAbandoned,
    deadlinesMissed,
    potentialValueLost: Math.round(potentialValueLost),
    timeOnUnsuccessful: Math.round(timeOnUnsuccessful),
    label: "estimate",
    disclaimer: OPPORTUNITY_COST_DISCLAIMER,
  };
}
