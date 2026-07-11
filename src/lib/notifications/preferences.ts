import { prisma } from "@/lib/prisma";
import type { NotificationCategory, NotificationPriority, NotificationType } from "@/generated/prisma/client";

export interface UpsertPreferenceInput {
  userId: string;
  category?: NotificationCategory | null;
  type?: NotificationType | null;
  enabled?: boolean;
  minimumPriority?: NotificationPriority | null;
  includeInDigest?: boolean;
}

export async function upsertNotificationPreference(input: UpsertPreferenceInput) {
  const existing = await prisma.notificationPreference.findFirst({
    where: {
      userId: input.userId,
      category: input.category ?? null,
      type: input.type ?? null,
    },
  });

  if (existing) {
    return prisma.notificationPreference.update({
      where: { id: existing.id },
      data: {
        enabled: input.enabled ?? existing.enabled,
        minimumPriority: input.minimumPriority ?? existing.minimumPriority,
        includeInDigest: input.includeInDigest ?? existing.includeInDigest,
      },
    });
  }

  return prisma.notificationPreference.create({
    data: {
      userId: input.userId,
      category: input.category ?? null,
      type: input.type ?? null,
      enabled: input.enabled ?? true,
      minimumPriority: input.minimumPriority ?? null,
      includeInDigest: input.includeInDigest ?? true,
    },
  });
}

export async function listNotificationPreferences(userId: string) {
  return prisma.notificationPreference.findMany({ where: { userId } });
}
