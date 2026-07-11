import { prisma } from "@/lib/prisma";
import type { ReminderRecurrence } from "@/generated/prisma/client";
import { recordTimelineEvent } from "./timeline";
import { publishNotification } from "@/lib/notifications";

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

export async function publishDueReminderNotifications(userId?: string) {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const reminders = await prisma.reminder.findMany({
    where: {
      isCompleted: false,
      notifyDashboard: true,
      dueAt: { lte: in24h },
      ...(userId
        ? { opportunity: { userId } }
        : {}),
    },
    include: {
      opportunity: { select: { id: true, title: true, userId: true } },
    },
  });

  for (const reminder of reminders) {
    const ownerId = reminder.opportunity?.userId;
    if (!ownerId) continue;
    await publishNotification({
      userId: ownerId,
      type: "REMINDER_DUE",
      category: "DEADLINE",
      priority: "HIGH",
      title: reminder.title,
      message: reminder.opportunity
        ? `Reminder for ${reminder.opportunity.title}`
        : reminder.title,
      source: { type: "REMINDER", id: reminder.id },
      action: reminder.opportunityId
        ? { label: "View opportunity", url: `/opportunities/${reminder.opportunityId}` }
        : { label: "View reminders", url: "/automations/reminders" },
      dedupe: { key: `reminder:${reminder.id}:${reminder.dueAt.toISOString()}` },
      opportunityId: reminder.opportunityId,
    });
  }
}

export async function getDueDashboardReminders() {
  await publishDueReminderNotifications();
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
