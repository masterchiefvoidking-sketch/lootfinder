import type { GoalProgress } from "./types";

export interface GoalRecord {
  id: string;
  goalType: string;
  title: string;
  description: string;
  targetValue: number | null;
  currentValue: number;
  period: string;
  isActive: boolean;
}

export interface GoalContext {
  grantsWonThisMonth: number;
  applicationsThisWeek: number;
  savingsCaptured: number;
  localOpportunitiesEngaged: number;
  avgPaperworkBurden: number;
  opportunitiesAboveMinValue: number;
}

export function computeGoalProgress(goal: GoalRecord, ctx: GoalContext): GoalProgress {
  let currentValue = goal.currentValue;

  switch (goal.goalType) {
    case "FIND_GRANT_MONTHLY":
      currentValue = ctx.grantsWonThisMonth;
      break;
    case "REDUCE_PAPERWORK":
      currentValue = Math.max(0, 10 - ctx.avgPaperworkBurden);
      break;
    case "FOCUS_LOCAL":
      currentValue = ctx.localOpportunitiesEngaged;
      break;
    case "MIN_VALUE_THRESHOLD":
      currentValue = ctx.opportunitiesAboveMinValue;
      break;
    case "LIMIT_APPLICATIONS_WEEKLY":
      currentValue = ctx.applicationsThisWeek;
      break;
    case "INCREASE_SAVINGS":
      currentValue = ctx.savingsCaptured;
      break;
    default:
      currentValue = goal.currentValue;
  }

  const target = goal.targetValue ?? 1;
  const percent =
    goal.goalType === "LIMIT_APPLICATIONS_WEEKLY"
      ? target > 0
        ? Math.min(100, Math.round((currentValue / target) * 100))
        : 0
      : target > 0
        ? Math.min(100, Math.round((currentValue / target) * 100))
        : 0;

  return {
    id: goal.id,
    title: goal.title,
    goalType: goal.goalType,
    targetValue: goal.targetValue,
    currentValue,
    percent,
    period: goal.period,
    isActive: goal.isActive,
  };
}

export function isGoalMet(goal: GoalRecord, ctx: GoalContext): boolean {
  const progress = computeGoalProgress(goal, ctx);
  if (goal.goalType === "LIMIT_APPLICATIONS_WEEKLY") {
    return progress.currentValue <= (goal.targetValue ?? Infinity);
  }
  return progress.percent >= 100;
}

export const GOAL_TYPE_LABELS: Record<string, string> = {
  FIND_GRANT_MONTHLY: "Find a grant this month",
  REDUCE_PAPERWORK: "Reduce paperwork burden",
  FOCUS_LOCAL: "Focus on local opportunities",
  MIN_VALUE_THRESHOLD: "Minimum value threshold",
  LIMIT_APPLICATIONS_WEEKLY: "Limit applications per week",
  INCREASE_SAVINGS: "Increase savings captured",
  CUSTOM: "Custom goal",
};

export const DEFAULT_GOAL_TARGETS: Record<string, number> = {
  FIND_GRANT_MONTHLY: 1,
  REDUCE_PAPERWORK: 5,
  FOCUS_LOCAL: 5,
  MIN_VALUE_THRESHOLD: 3,
  LIMIT_APPLICATIONS_WEEKLY: 5,
  INCREASE_SAVINGS: 500,
};
