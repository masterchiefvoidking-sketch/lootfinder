import type { OpportunityCategory, ReminderType } from "@/generated/prisma/client";
import { DEFAULT_DEADLINE_REMINDER_DAYS, type DeadlineReminderSpec } from "./types";

export function getDeadlineReminderDays(custom?: number[]): number[] {
  if (custom?.length) return [...custom].sort((a, b) => b - a);
  return DEFAULT_DEADLINE_REMINDER_DAYS;
}

export function inferReminderType(category: OpportunityCategory): ReminderType {
  switch (category) {
    case "AUCTIONS":
      return "AUCTION_ENDING";
    case "REBATES":
    case "TAX_CREDITS":
      return "REBATE_SUBMISSION";
    case "GRANTS":
    case "LOCAL_PROGRAMS":
      return "GRANT_OPENING";
    case "LOANS":
    case "BUSINESS_FUNDING":
      return "LOAN_EXPIRATION";
    default:
      return "APPLICATION_DEADLINE";
  }
}

export function generateDeadlineReminders(
  opportunityId: string,
  title: string,
  deadline: Date,
  category: OpportunityCategory,
  customDays?: number[]
): (DeadlineReminderSpec & { dueAt: Date; opportunityId: string })[] {
  const days = getDeadlineReminderDays(customDays);
  const reminderType = inferReminderType(category);
  const specs: (DeadlineReminderSpec & { dueAt: Date; opportunityId: string })[] = [];

  for (const daysBefore of days) {
    const dueAt = new Date(deadline);
    dueAt.setDate(dueAt.getDate() - daysBefore);
    dueAt.setHours(9, 0, 0, 0);

    if (dueAt.getTime() < Date.now()) continue;

    const label =
      daysBefore === 0
        ? "Today"
        : daysBefore === 1
          ? "Tomorrow"
          : `${daysBefore} days`;

    specs.push({
      opportunityId,
      daysBefore,
      reminderType,
      title: `${label}: ${title}`,
      dueAt,
    });
  }

  return specs;
}

export function nextCheckDate(
  interval: string,
  from: Date = new Date(),
  customDays?: number
): Date {
  const next = new Date(from);
  switch (interval) {
    case "DAILY":
      next.setDate(next.getDate() + 1);
      break;
    case "WEEKLY":
      next.setDate(next.getDate() + 7);
      break;
    case "MONTHLY":
      next.setMonth(next.getMonth() + 1);
      break;
    case "CUSTOM":
      next.setDate(next.getDate() + (customDays ?? 7));
      break;
    default:
      return next;
  }
  next.setHours(9, 0, 0, 0);
  return next;
}
