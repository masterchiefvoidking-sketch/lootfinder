import { prisma } from "@/lib/prisma";
import { serializeMetadata } from "./metadata";
import type { PublishNotificationInput } from "./types";

export async function publishNotification(input: PublishNotificationInput) {
  const now = new Date();
  const data = {
    userId: input.userId,
    profileId: input.profileId ?? null,
    type: input.type,
    category: input.category,
    priority: input.priority,
    title: input.title,
    message: input.message,
    sourceType: input.source?.type ?? null,
    sourceId: input.source?.id ?? null,
    actionUrl: input.action?.url ?? null,
    actionLabel: input.action?.label ?? null,
    dedupeKey: input.dedupe?.key ?? null,
    opportunityId: input.opportunityId ?? null,
    legacySourceId: input.legacySourceId ?? null,
    occurredAt: input.occurredAt ?? now,
    expiresAt: input.expiresAt ?? null,
    metadata: serializeMetadata(input.metadata),
    migratedFrom: input.migratedFrom ?? null,
  };

  if (input.dedupe?.key) {
    const existing = await prisma.notification.findFirst({
      where: { userId: input.userId, dedupeKey: input.dedupe.key },
    });

    if (existing) {
      if (existing.dismissedAt && !input.dedupe.allowAfterDismissal) {
        return existing;
      }
      if (existing.archivedAt) {
        return existing;
      }

      return prisma.notification.update({
        where: { id: existing.id },
        data: {
          ...data,
          isRead: false,
          readAt: null,
          dismissedAt: existing.dismissedAt && input.dedupe.allowAfterDismissal ? null : existing.dismissedAt,
          snoozedUntil: null,
        },
        include: { opportunity: { select: { id: true, title: true } } },
      });
    }
  }

  return prisma.notification.create({
    data,
    include: { opportunity: { select: { id: true, title: true } } },
  });
}
