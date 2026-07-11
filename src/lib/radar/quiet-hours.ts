import type { QuietHoursMode } from "./types";

export interface QuietHoursConfig {
  mode: QuietHoursMode;
  startHour: number;
  endHour: number;
  emergencyOnly: boolean;
  customSchedule?: Record<string, boolean>;
}

export function isQuietHours(config: QuietHoursConfig, now = new Date()): boolean {
  const hour = now.getHours();
  const day = now.getDay();
  const isWeekend = day === 0 || day === 6;

  switch (config.mode) {
    case "OFF":
      return false;
    case "WORKING_HOURS":
      return hour < 9 || hour >= 17 || isWeekend;
    case "WEEKENDS":
      return isWeekend;
    case "VACATION":
      return true;
    case "EMERGENCY_ONLY":
      return true;
    case "CUSTOM":
      if (config.customSchedule) {
        const dayKey = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][day]!;
        return config.customSchedule[dayKey] === false;
      }
      return hour >= config.startHour || hour < config.endHour;
    default:
      return hour >= config.startHour || hour < config.endHour;
  }
}

export function shouldDeliverAlert(
  config: QuietHoursConfig,
  severity: string,
  now = new Date(),
): boolean {
  if (!isQuietHours(config, now)) return true;
  if (config.emergencyOnly || config.mode === "EMERGENCY_ONLY") {
    return severity === "CRITICAL";
  }
  return false;
}
