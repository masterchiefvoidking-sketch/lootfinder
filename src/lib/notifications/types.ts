import type {
  NotificationCategory,
  NotificationPriority,
  NotificationSourceType,
  NotificationType,
  Prisma,
} from "@/generated/prisma/client";

export type { NotificationCategory, NotificationPriority, NotificationSourceType, NotificationType };

export type NotificationStatus =
  | "UNREAD"
  | "READ"
  | "SNOOZED"
  | "DISMISSED"
  | "ARCHIVED"
  | "EXPIRED";

export interface NotificationSourceRef {
  type: NotificationSourceType;
  id: string;
}

export interface NotificationActionRef {
  label: string;
  url: string;
}

export interface NotificationDedupeRef {
  key: string;
  allowAfterDismissal?: boolean;
}

export interface PublishNotificationInput {
  userId: string;
  profileId?: string | null;
  type: NotificationType;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  message: string;
  source?: NotificationSourceRef | null;
  action?: NotificationActionRef | null;
  dedupe?: NotificationDedupeRef | null;
  opportunityId?: string | null;
  legacySourceId?: string | null;
  occurredAt?: Date;
  expiresAt?: Date | null;
  metadata?: Record<string, unknown>;
  migratedFrom?: string;
}

export interface ListNotificationsOptions {
  userId: string;
  limit?: number;
  cursor?: string;
  status?: NotificationStatus | NotificationStatus[];
  category?: NotificationCategory | NotificationCategory[];
  priority?: NotificationPriority | NotificationPriority[];
  profileId?: string | null;
  includeDismissed?: boolean;
  includeArchived?: boolean;
  includeExpired?: boolean;
  includeSnoozed?: boolean;
  unreadOnly?: boolean;
  createdAfter?: Date;
  createdBefore?: Date;
}

export type NotificationRecord = Prisma.NotificationGetPayload<{
  include: { opportunity: { select: { id: true; title: true } } };
}>;

export interface ListNotificationsResult {
  items: NotificationRecord[];
  nextCursor: string | null;
  total?: number;
}
