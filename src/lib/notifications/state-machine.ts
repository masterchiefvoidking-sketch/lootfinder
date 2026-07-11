import type { NotificationStatus } from "./types";

export interface NotificationTimestamps {
  isRead: boolean;
  readAt: Date | null;
  snoozedUntil: Date | null;
  dismissedAt: Date | null;
  archivedAt: Date | null;
  expiresAt: Date | null;
}

const TRANSITIONS: Record<NotificationStatus, NotificationStatus[]> = {
  UNREAD: ["READ", "SNOOZED", "DISMISSED", "ARCHIVED", "EXPIRED"],
  READ: ["UNREAD", "SNOOZED", "DISMISSED", "ARCHIVED", "EXPIRED"],
  SNOOZED: ["UNREAD", "READ", "DISMISSED", "ARCHIVED", "EXPIRED"],
  DISMISSED: ["ARCHIVED"],
  ARCHIVED: ["UNREAD"],
  EXPIRED: [],
};

export function deriveNotificationStatus(
  record: NotificationTimestamps,
  now = new Date(),
): NotificationStatus {
  if (record.expiresAt && record.expiresAt <= now) return "EXPIRED";
  if (record.archivedAt) return "ARCHIVED";
  if (record.dismissedAt) return "DISMISSED";
  if (record.snoozedUntil && record.snoozedUntil > now) return "SNOOZED";
  if (record.isRead || record.readAt) return "READ";
  return "UNREAD";
}

export function assertTransitionAllowed(
  from: NotificationStatus,
  to: NotificationStatus,
): void {
  if (from === to) return;
  const allowed = TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new Error(`Invalid notification transition: ${from} → ${to}`);
  }
}

export function isActiveNotification(
  record: NotificationTimestamps,
  now = new Date(),
): boolean {
  const status = deriveNotificationStatus(record, now);
  return status === "UNREAD" || status === "READ" || status === "SNOOZED";
}

export function isUnreadActive(
  record: NotificationTimestamps,
  now = new Date(),
): boolean {
  const status = deriveNotificationStatus(record, now);
  return status === "UNREAD";
}

export function activeNotificationWhere(now = new Date()) {
  return {
    archivedAt: null,
    dismissedAt: null,
    isSuppressed: false,
    AND: [
      { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      {
        OR: [{ snoozedUntil: null }, { snoozedUntil: { lte: now } }],
      },
    ],
  };
}

export function unreadNotificationWhere(now = new Date()) {
  return {
    ...activeNotificationWhere(now),
    isRead: false,
    readAt: null,
  };
}
