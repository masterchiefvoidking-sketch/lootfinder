import { prisma } from "@/lib/prisma";
import type { ReminderRecurrence } from "@/generated/prisma/client";
import { recordTimelineEvent } from "./timeline";

export interface CreateReminderInput {
  opportunityId?: string;
  title: string;
  dueAt: Date;
  recurrence?: ReminderRecurrence;
  notifyDashboard?: boolean;
  notifyEmail?: boolean;
  notifyPush?: boolean;
}

export function offsetDueDate(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(9, 0, 0, 0);
  return d;
}

export async function createReminder(input: CreateReminderInput) {
  const reminder = await prisma.reminder.create({
    data: {
      opportunityId: input.opportunityId ?? null,
      title: input.title,
      dueAt: input.dueAt,
      recurrence: input.recurrence ?? "NONE",
      notifyDashboard: input.notifyDashboard ?? true,
      notifyEmail: input.notifyEmail ?? false,
      notifyPush: input.notifyPush ?? false,
    },
  });

  if (input.opportunityId) {
    await recordTimelineEvent(
      input.opportunityId,
      "REMINDER_CREATED",
      `Reminder set: ${input.title}`,
      { reminderId: reminder.id, dueAt: input.dueAt.toISOString() }
    );
  }

  return reminder;
}

export async function getUpcomingReminders(limit = 10) {
  return prisma.reminder.findMany({
    where: { isCompleted: false, dueAt: { gte: new Date() } },
    orderBy: { dueAt: "asc" },
    take: limit,
    include: { opportunity: { select: { id: true, title: true } } },
  });
}

export async function getRemindersForOpportunity(opportunityId: string) {
  return prisma.reminder.findMany({
    where: { opportunityId },
    orderBy: { dueAt: "asc" },
  });
}

export async function completeReminder(id: string) {
  return prisma.reminder.update({
    where: { id },
    data: { isCompleted: true },
  });
}

export async function getDueDashboardReminders() {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return prisma.reminder.findMany({
    where: {
      isCompleted: false,
      notifyDashboard: true,
      dueAt: { lte: in24h },
    },
    include: { opportunity: { select: { id: true, title: true } } },
    orderBy: { dueAt: "asc" },
  });
}
