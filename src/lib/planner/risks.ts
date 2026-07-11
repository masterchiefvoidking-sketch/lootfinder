import type { RiskInput } from "./types";
import type { ProjectRiskSeverity } from "@/generated/prisma/client";

export interface RiskRecord extends RiskInput {
  id: string;
  isResolved: boolean;
}

export function analyzeProjectRisks(input: {
  budgetVariance: number;
  estimatedBudget: number;
  overdueTasks: number;
  missingDocuments: number;
  unfundedGap: number;
  overdueMilestones: number;
  pendingOpportunities: number;
}): RiskInput[] {
  const risks: RiskInput[] = [];

  if (input.estimatedBudget > 0 && input.budgetVariance > input.estimatedBudget * 0.15) {
    risks.push({
      title: "Budget overrun risk",
      description: `Confirmed costs exceed estimates by ${Math.round((input.budgetVariance / input.estimatedBudget) * 100)}%`,
      riskType: "budget_overrun",
      severity: "HIGH",
      mitigation: "Review quotes and reduce scope or increase contingency",
    });
  }

  if (input.overdueTasks > 0) {
    risks.push({
      title: "Missed task deadlines",
      description: `${input.overdueTasks} task(s) are past due`,
      riskType: "missed_deadline",
      severity: input.overdueTasks >= 3 ? "HIGH" : "MEDIUM",
      mitigation: "Reprioritize tasks and adjust timeline",
    });
  }

  if (input.missingDocuments > 0) {
    risks.push({
      title: "Missing documentation",
      description: `${input.missingDocuments} required document(s) not yet collected`,
      riskType: "missing_documentation",
      severity: "MEDIUM",
      mitigation: "Upload documents to vault and link to project",
    });
  }

  if (input.unfundedGap > 0) {
    risks.push({
      title: "Funding uncertainty",
      description: `Remaining funding gap of $${input.unfundedGap.toLocaleString()}`,
      riskType: "funding_uncertainty",
      severity: input.unfundedGap > input.estimatedBudget * 0.3 ? "HIGH" : "MEDIUM",
      mitigation: "Search for additional grants, rebates, or financing",
    });
  }

  if (input.overdueMilestones > 0) {
    risks.push({
      title: "Timeline delays",
      description: `${input.overdueMilestones} milestone(s) overdue`,
      riskType: "permit_delay",
      severity: "MEDIUM",
      mitigation: "Update milestone dates and notify stakeholders",
    });
  }

  return risks;
}

export function openRiskCount(risks: RiskRecord[]): number {
  return risks.filter((r) => !r.isResolved).length;
}

export function riskSeverityScore(risks: RiskRecord[]): number {
  const weights: Record<ProjectRiskSeverity, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
  return risks
    .filter((r) => !r.isResolved)
    .reduce((sum, r) => sum + (weights[r.severity ?? "MEDIUM"] ?? 2), 0);
}
