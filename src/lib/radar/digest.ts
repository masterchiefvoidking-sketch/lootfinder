import type { DigestContent, DigestMode } from "./types";
import type { ChangeSeverity } from "./types";

export interface DigestEvent {
  title: string;
  severity: ChangeSeverity;
  recommendation: string;
  priorityScore: number;
}

export function generateDigest(
  mode: DigestMode,
  events: DigestEvent[],
  missedCount = 0,
  trendCount = 0,
): DigestContent {
  const sorted = [...events].sort((a, b) => b.priorityScore - a.priorityScore);
  const critical = sorted.filter((e) => ["CRITICAL", "IMPORTANT"].includes(e.severity));

  const modeLabels: Record<DigestMode, string> = {
    IMMEDIATE: "Immediate Alert",
    MORNING_BRIEF: "Morning Brief",
    EVENING_BRIEF: "Evening Brief",
    DAILY_SUMMARY: "Daily Summary",
    WEEKLY_SUMMARY: "Weekly Summary",
    MONTHLY_REPORT: "Monthly Intelligence Report",
  };

  const topEvents = mode === "IMMEDIATE" ? critical.slice(0, 3) : sorted.slice(0, 10);

  const summaryParts: string[] = [];
  if (critical.length) summaryParts.push(`${critical.length} high-priority changes`);
  if (sorted.length - critical.length) summaryParts.push(`${sorted.length - critical.length} other updates`);
  if (missedCount) summaryParts.push(`${missedCount} missed opportunities`);
  if (trendCount) summaryParts.push(`${trendCount} trends detected`);

  return {
    title: modeLabels[mode],
    summary: summaryParts.length ? summaryParts.join(" · ") : "No significant changes detected",
    events: topEvents.map((e) => ({
      title: e.title,
      severity: e.severity,
      recommendation: e.recommendation,
    })),
    missedCount,
    trendCount,
  };
}

export function shouldDeliverDigest(
  mode: DigestMode,
  lastDeliveredAt: Date | null,
  now = new Date(),
): boolean {
  if (mode === "IMMEDIATE") return true;
  if (!lastDeliveredAt) return true;

  const hoursSince = (now.getTime() - lastDeliveredAt.getTime()) / (1000 * 60 * 60);

  switch (mode) {
    case "MORNING_BRIEF":
    case "EVENING_BRIEF":
    case "DAILY_SUMMARY":
      return hoursSince >= 20;
    case "WEEKLY_SUMMARY":
      return hoursSince >= 168;
    case "MONTHLY_REPORT":
      return hoursSince >= 720;
    default:
      return true;
  }
}
