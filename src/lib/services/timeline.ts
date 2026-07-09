import { prisma } from "@/lib/prisma";
import type { TimelineEventType } from "@/generated/prisma/client";

export async function recordTimelineEvent(
  opportunityId: string,
  type: TimelineEventType,
  description: string,
  metadata?: Record<string, unknown>
) {
  return prisma.timelineEvent.create({
    data: {
      opportunityId,
      type,
      description,
      metadata: JSON.stringify(metadata ?? {}),
    },
  });
}

export async function getTimeline(opportunityId: string) {
  return prisma.timelineEvent.findMany({
    where: { opportunityId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getRecentTimeline(limit = 20) {
  return prisma.timelineEvent.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      opportunity: { select: { id: true, title: true } },
    },
  });
}
