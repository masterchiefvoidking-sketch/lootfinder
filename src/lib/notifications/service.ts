import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { assertNotificationOwned } from "@/lib/auth/ownership";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import {
  activeNotificationWhere,
  assertTransitionAllowed,
  deriveNotificationStatus,
  unreadNotificationWhere,
} from "./state-machine";
import type {
  ListNotificationsOptions,
  ListNotificationsResult,
  NotificationStatus,
} from "./types";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

function clampLimit(limit?: number) {
  return Math.min(Math.max(limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
}

function statusFilter(
  status: NotificationStatus | NotificationStatus[] | undefined,
  now: Date,
): Prisma.NotificationWhereInput {
  if (!status) return {};
  const statuses = Array.isArray(status) ? status : [status];
  const or: Prisma.NotificationWhereInput[] = [];

  for (const s of statuses) {
    switch (s) {
      case "UNREAD":
        or.push({ isRead: false, readAt: null, dismissedAt: null, archivedAt: null });
        break;
      case "READ":
        or.push({ OR: [{ isRead: true }, { readAt: { not: null } }], dismissedAt: null, archivedAt: null });
        break;
      case "SNOOZED":
        or.push({ snoozedUntil: { gt: now }, dismissedAt: null, archivedAt: null });
        break;
      case "DISMISSED":
        or.push({ dismissedAt: { not: null }, archivedAt: null });
        break;
      case "ARCHIVED":
        or.push({ archivedAt: { not: null } });
        break;
      case "EXPIRED":
        or.push({ expiresAt: { lte: now } });
        break;
    }
  }

  return or.length ? { OR: or } : {};
}

export async function listNotifications(
  options: ListNotificationsOptions,
): Promise<ListNotificationsResult> {
  const now = new Date();
  const limit = clampLimit(options.limit);
  const where: Prisma.NotificationWhereInput = {
    userId: options.userId,
    ...(options.profileId ? { profileId: options.profileId } : {}),
    ...(options.unreadOnly ? unreadNotificationWhere(now) : {}),
    ...(!options.includeArchived && !options.status ? { archivedAt: null } : {}),
    ...(!options.includeDismissed && !options.status ? { dismissedAt: null } : {}),
    ...(!options.includeExpired && !options.status
      ? { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }
      : {}),
    ...(!options.includeSnoozed && !options.status
      ? { OR: [{ snoozedUntil: null }, { snoozedUntil: { lte: now } }] }
      : {}),
    ...(options.category
      ? {
          category: Array.isArray(options.category)
            ? { in: options.category }
            : options.category,
        }
      : {}),
    ...(options.priority
      ? {
          priority: Array.isArray(options.priority)
            ? { in: options.priority }
            : options.priority,
        }
      : {}),
    ...(options.createdAfter ? { createdAt: { gte: options.createdAfter } } : {}),
    ...(options.createdBefore ? { createdAt: { lte: options.createdBefore } } : {}),
    ...statusFilter(options.status, now),
    ...(options.cursor ? { id: { lt: options.cursor } } : {}),
    isSuppressed: false,
  };

  const items = await prisma.notification.findMany({
    where,
    include: { opportunity: { select: { id: true, title: true } } },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    take: limit + 1,
  });

  const hasMore = items.length > limit;
  const page = hasMore ? items.slice(0, limit) : items;

  return {
    items: page,
    nextCursor: hasMore ? page[page.length - 1]?.id ?? null : null,
  };
}

export async function getNotification(userId: string, id: string) {
  await assertNotificationOwned(userId, id);
  return prisma.notification.findFirst({
    where: { id, userId },
    include: { opportunity: { select: { id: true, title: true } } },
  });
}

async function loadOwned(userId: string, id: string) {
  const record = await prisma.notification.findFirst({ where: { id, userId } });
  if (!record) await assertNotificationOwned(userId, id);
  return record!;
}

export async function markNotificationRead(userId: string, id: string) {
  const record = await loadOwned(userId, id);
  const from = deriveNotificationStatus(record);
  assertTransitionAllowed(from, from === "SNOOZED" ? "READ" : "READ");
  const now = new Date();
  return prisma.notification.update({
    where: { id },
    data: { isRead: true, readAt: record.readAt ?? now, snoozedUntil: null },
    include: { opportunity: { select: { id: true, title: true } } },
  });
}

export async function markNotificationUnread(userId: string, id: string) {
  const record = await loadOwned(userId, id);
  const from = deriveNotificationStatus(record);
  assertTransitionAllowed(from, "UNREAD");
  return prisma.notification.update({
    where: { id },
    data: { isRead: false, readAt: null },
    include: { opportunity: { select: { id: true, title: true } } },
  });
}

export async function snoozeNotification(userId: string, id: string, until: Date) {
  const record = await loadOwned(userId, id);
  const from = deriveNotificationStatus(record);
  assertTransitionAllowed(from, "SNOOZED");
  return prisma.notification.update({
    where: { id },
    data: { snoozedUntil: until },
    include: { opportunity: { select: { id: true, title: true } } },
  });
}

export async function dismissNotification(userId: string, id: string) {
  const record = await loadOwned(userId, id);
  const from = deriveNotificationStatus(record);
  assertTransitionAllowed(from, "DISMISSED");
  const now = new Date();
  return prisma.notification.update({
    where: { id },
    data: { dismissedAt: now, isRead: true, readAt: record.readAt ?? now },
    include: { opportunity: { select: { id: true, title: true } } },
  });
}

export async function archiveNotification(userId: string, id: string) {
  const record = await loadOwned(userId, id);
  const from = deriveNotificationStatus(record);
  assertTransitionAllowed(from, "ARCHIVED");
  const now = new Date();
  return prisma.notification.update({
    where: { id },
    data: { archivedAt: now },
    include: { opportunity: { select: { id: true, title: true } } },
  });
}

export async function restoreNotification(userId: string, id: string) {
  const record = await loadOwned(userId, id);
  const from = deriveNotificationStatus(record);
  assertTransitionAllowed(from, "UNREAD");
  return prisma.notification.update({
    where: { id },
    data: { archivedAt: null, dismissedAt: null },
    include: { opportunity: { select: { id: true, title: true } } },
  });
}

export async function expireNotifications(userId: string, before = new Date()) {
  return prisma.notification.updateMany({
    where: {
      userId,
      expiresAt: { lte: before },
      archivedAt: null,
    },
    data: { archivedAt: before },
  });
}

export async function deleteNotification(userId: string, id: string) {
  await assertNotificationOwned(userId, id);
  await auditSensitiveMutation(userId, "administrative", "notification.delete", "Notification", id);
  return prisma.notification.delete({ where: { id } });
}

export async function countUnreadNotifications(userId: string) {
  const now = new Date();
  return prisma.notification.count({ where: { userId, ...unreadNotificationWhere(now) } });
}

export async function bulkMarkNotificationsRead(userId: string, ids: string[]) {
  const owned = await prisma.notification.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true },
  });
  const ownedIds = owned.map((n) => n.id);
  if (ownedIds.length === 0) return { count: 0 };
  const now = new Date();
  const result = await prisma.notification.updateMany({
    where: { userId, id: { in: ownedIds } },
    data: { isRead: true, readAt: now, snoozedUntil: null },
  });
  return { count: result.count };
}

export async function bulkArchiveNotifications(userId: string, ids: string[]) {
  const owned = await prisma.notification.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true },
  });
  const ownedIds = owned.map((n) => n.id);
  if (ownedIds.length === 0) return { count: 0 };
  await auditSensitiveMutation(userId, "administrative", "notification.bulk_archive", "Notification", ownedIds.join(","), {
    count: ownedIds.length,
  });
  const now = new Date();
  const result = await prisma.notification.updateMany({
    where: { userId, id: { in: ownedIds } },
    data: { archivedAt: now },
  });
  return { count: result.count };
}

export async function bulkDismissNotifications(userId: string, ids: string[]) {
  const owned = await prisma.notification.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true, readAt: true },
  });
  if (owned.length === 0) return { count: 0 };
  const now = new Date();
  let count = 0;
  for (const n of owned) {
    await prisma.notification.update({
      where: { id: n.id },
      data: { dismissedAt: now, isRead: true, readAt: n.readAt ?? now },
    });
    count++;
  }
  return { count };
}

export async function listActiveNotifications(userId: string, unreadOnly = false, limit = 50) {
  const now = new Date();
  return prisma.notification.findMany({
    where: {
      userId,
      ...(unreadOnly ? unreadNotificationWhere(now) : activeNotificationWhere(now)),
    },
    include: { opportunity: { select: { id: true, title: true } } },
    orderBy: [{ priority: "asc" }, { occurredAt: "desc" }],
    take: limit,
  });
}
