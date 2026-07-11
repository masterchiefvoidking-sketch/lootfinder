import type { ProgressMetrics, BudgetSummary } from "./types";
import type { ProjectOpportunityLinkStatus } from "@/generated/prisma/client";
import { taskCompletionRate } from "./tasks";
import { timelineCompletionRate } from "./timeline";
import type { TimelineEntry } from "./types";
import type { TaskRecord } from "./tasks";
import { fundingProgress } from "./budget";

export function calculateProgress(input: {
  budget: BudgetSummary;
  estimatedBudget: number;
  confirmedFunding: number;
  potentialFunding: number;
  tasks: TaskRecord[];
  documentsTotal: number;
  documentsCompleted: number;
  timeline: TimelineEntry[];
  opportunities: { status: ProjectOpportunityLinkStatus }[];
}): ProgressMetrics {
  const budgetCompletion =
    input.estimatedBudget > 0
      ? Math.min(100, Math.round((input.budget.totalConfirmed / input.estimatedBudget) * 100))
      : 0;

  const taskCompletion = taskCompletionRate(input.tasks);
  const fundingCompletion = fundingProgress(
    input.estimatedBudget,
    input.confirmedFunding,
    input.potentialFunding
  );

  const documentCompletion =
    input.documentsTotal > 0
      ? Math.round((input.documentsCompleted / input.documentsTotal) * 100)
      : 100;

  const timelineCompletion = timelineCompletionRate(input.timeline);

  const terminalStatuses: ProjectOpportunityLinkStatus[] = ["APPROVED", "COMPLETED", "REJECTED"];
  const opportunityCompletion =
    input.opportunities.length > 0
      ? Math.round(
          (input.opportunities.filter((o) => terminalStatuses.includes(o.status)).length /
            input.opportunities.length) *
            100
        )
      : 0;

  const weights = {
    budget: 0.2,
    task: 0.2,
    funding: 0.25,
    document: 0.1,
    timeline: 0.15,
    opportunity: 0.1,
  };

  const overallHealth = Math.round(
    budgetCompletion * weights.budget +
      taskCompletion * weights.task +
      fundingCompletion * weights.funding +
      documentCompletion * weights.document +
      timelineCompletion * weights.timeline +
      opportunityCompletion * weights.opportunity
  );

  const healthLabel =
    overallHealth >= 80 ? "On Track" : overallHealth >= 60 ? "Progressing" : overallHealth >= 40 ? "Needs Attention" : "At Risk";

  return {
    budgetCompletion,
    taskCompletion,
    fundingCompletion,
    documentCompletion,
    timelineCompletion,
    opportunityCompletion,
    overallHealth,
    healthLabel,
  };
}

export function estimatedFinancialImpact(input: {
  confirmedFunding: number;
  potentialFunding: number;
  contributedOpportunityValue: number;
  estimatedROI: number;
}): number {
  return input.confirmedFunding + input.potentialFunding * 0.7 + input.contributedOpportunityValue + input.estimatedROI;
}
