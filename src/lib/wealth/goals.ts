import type { WealthGoalType } from "./types";

export interface WealthGoalRecord {
  id: string;
  goalType: WealthGoalType;
  title: string;
  targetValue: number | null;
  currentValue: number;
  isActive: boolean;
}

export interface WealthGoalContext {
  moneySavedConfirmed: number;
  moneyEarnedConfirmed: number;
  grantsWon: number;
  applicationsCompleted: number;
  assetsAcquired: number;
  utilitySavings: number;
}

export function computeWealthGoalProgress(
  goal: WealthGoalRecord,
  ctx: WealthGoalContext
): { currentValue: number; percent: number } {
  let currentValue = goal.currentValue;

  switch (goal.goalType) {
    case "SAVE_AMOUNT":
      currentValue = ctx.moneySavedConfirmed;
      break;
    case "EARN_AMOUNT":
      currentValue = ctx.moneyEarnedConfirmed;
      break;
    case "RECEIVE_GRANT":
      currentValue = ctx.grantsWon;
      break;
    case "REDUCE_UTILITY":
      currentValue = ctx.utilitySavings;
      break;
    case "ACQUIRE_EQUIPMENT":
      currentValue = ctx.assetsAcquired;
      break;
    case "COMPLETE_APPLICATIONS":
      currentValue = ctx.applicationsCompleted;
      break;
    case "FUND_STARTUP":
      currentValue = ctx.moneyEarnedConfirmed;
      break;
    default:
      currentValue = goal.currentValue;
  }

  const target = goal.targetValue ?? 1;
  const percent = target > 0 ? Math.min(100, Math.round((currentValue / target) * 100)) : 0;

  return { currentValue, percent };
}

export const DEFAULT_WEALTH_GOALS: { goalType: WealthGoalType; title: string; targetValue: number }[] = [
  { goalType: "SAVE_AMOUNT", title: "Save $5,000", targetValue: 5000 },
  { goalType: "RECEIVE_GRANT", title: "Receive one grant", targetValue: 1 },
  { goalType: "COMPLETE_APPLICATIONS", title: "Complete ten applications", targetValue: 10 },
];
