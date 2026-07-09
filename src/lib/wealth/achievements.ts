import type { AchievementType } from "./types";
import { ACHIEVEMENT_LABELS } from "./types";
import type { ROIMetrics } from "./types";

export interface AchievementUnlock {
  type: AchievementType;
  title: string;
  description: string;
  valueAtUnlock?: number;
}

export function checkAchievements(
  metrics: ROIMetrics,
  existing: AchievementType[],
  extras: {
    highestSingleValue?: number;
    bestReturnPerHour?: number;
    consecutiveWins?: number;
    grantWon?: boolean;
  } = {}
): AchievementUnlock[] {
  const unlocks: AchievementUnlock[] = [];

  const tryUnlock = (type: AchievementType, condition: boolean, description: string, value?: number) => {
    if (condition && !existing.includes(type)) {
      unlocks.push({
        type,
        title: ACHIEVEMENT_LABELS[type],
        description,
        valueAtUnlock: value,
      });
    }
  };

  tryUnlock("FIRST_100_SAVED", metrics.moneySavedConfirmed >= 100, "Saved $100 or more (confirmed)", metrics.moneySavedConfirmed);
  tryUnlock("FIRST_GRANT_WON", extras.grantWon === true, "Won your first grant");
  tryUnlock("FIRST_1000_EARNED", metrics.moneyEarnedConfirmed >= 1000, "Earned $1,000 or more (confirmed)", metrics.moneyEarnedConfirmed);
  tryUnlock("TEN_SUCCESSFUL_APPLICATIONS", metrics.applicationsWon >= 10, `${metrics.applicationsWon} successful applications`);
  tryUnlock("FIVE_CONSECUTIVE_WINS", (extras.consecutiveWins ?? 0) >= 5, "Five wins in a row");
  tryUnlock("TEN_THOUSAND_LIFETIME", metrics.lifetimeValueConfirmed >= 10000, " $10,000+ confirmed lifetime value", metrics.lifetimeValueConfirmed);
  tryUnlock("HIGHEST_SINGLE_OPPORTUNITY", (extras.highestSingleValue ?? 0) >= 5000, `Single opportunity worth $${extras.highestSingleValue}`, extras.highestSingleValue);
  tryUnlock("MOST_EFFICIENT_OPPORTUNITY", (extras.bestReturnPerHour ?? 0) >= 100, `$${extras.bestReturnPerHour}/hr return`, extras.bestReturnPerHour);

  return unlocks;
}
