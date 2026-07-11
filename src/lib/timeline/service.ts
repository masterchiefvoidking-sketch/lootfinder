import { prisma } from "@/lib/prisma";
import { assertActivityEventOwned } from "@/lib/auth/ownership";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import { AuthorizationError } from "@/lib/auth/authorization";
import { publishTimelineEvent, publishTimelineEventBatch, mapActivityEventRecord } from "./bus";
import { buildActivityWhere } from "./filters";
import { renderActivityEvent } from "./render";
import { PERF_LIMITS, clampLimit, sliceCursorPage } from "@/lib/performance";
import type { TimelineSearchFilters, ActivityEventRecord } from "./types";

export {
  publishTimelineEvent,
  publishTimelineEventBatch,
};

export async function listTimelineEvents(
  userId: string,
  opts?: { filters?: TimelineSearchFilters; limit?: number; cursor?: string },
) {
  const limit = clampLimit(
    opts?.limit,
    PERF_LIMITS.timeline.default,
    PERF_LIMITS.timeline.max,
  );

  const rows = await prisma.activityEvent.findMany({
    where: buildActivityWhere(userId, opts?.filters),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(opts?.cursor ? { cursor: { id: opts.cursor }, skip: 1 } : {}),
    select: {
      id: true,
      userId: true,
      profileId: true,
      category: true,
      eventType: true,
      severity: true,
      priority: true,
      visibility: true,
      status: true,
      title: true,
      subtitle: true,
      summary: true,
      descriptionMd: true,
      tagsJson: true,
      sourceType: true,
      sourceId: true,
      relatedObjectsJson: true,
      threadId: true,
      correlationId: true,
      deepLink: true,
      publisher: true,
      schemaVersion: true,
      isFavorite: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const page = sliceCursorPage(rows, limit);
  return {
    items: page.items.map(mapActivityEventRecord),
    nextCursor: page.nextCursor ?? undefined,
  };
}

export async function searchTimelineEvents(
  userId: string,
  filters: TimelineSearchFilters,
  opts?: { limit?: number; cursor?: string },
) {
  return listTimelineEvents(userId, { filters, ...opts });
}

export async function getTimelineEvent(userId: string, id: string): Promise<ActivityEventRecord> {
  await assertActivityEventOwned(userId, id);
  const row = await prisma.activityEvent.findFirstOrThrow({
    where: { id, userId },
    select: {
      id: true,
      userId: true,
      profileId: true,
      category: true,
      eventType: true,
      severity: true,
      priority: true,
      visibility: true,
      status: true,
      title: true,
      subtitle: true,
      summary: true,
      descriptionMd: true,
      tagsJson: true,
      sourceType: true,
      sourceId: true,
      relatedObjectsJson: true,
      threadId: true,
      correlationId: true,
      deepLink: true,
      publisher: true,
      schemaVersion: true,
      isFavorite: true,
      metadataJson: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return mapActivityEventRecord(row);
}

export async function getCorrelationChain(userId: string, correlationId: string) {
  return listTimelineEvents(userId, {
    filters: { correlationId },
    limit: 100,
  });
}

export async function getActivityThread(userId: string, threadId: string) {
  return listTimelineEvents(userId, {
    filters: { threadId },
    limit: 100,
  });
}

export async function archiveTimelineEvent(userId: string, id: string) {
  await assertActivityEventOwned(userId, id);
  const row = await prisma.activityEvent.update({
    where: { id },
    data: { status: "ARCHIVED" },
  });
  return mapActivityEventRecord(row);
}

export async function pinTimelineEvent(userId: string, id: string) {
  await assertActivityEventOwned(userId, id);
  const row = await prisma.activityEvent.update({
    where: { id },
    data: { status: "PINNED" },
  });
  return mapActivityEventRecord(row);
}

export async function favoriteTimelineEvent(userId: string, id: string, favorite = true) {
  await assertActivityEventOwned(userId, id);
  const row = await prisma.activityEvent.update({
    where: { id },
    data: { isFavorite: favorite },
  });
  return mapActivityEventRecord(row);
}

export async function restoreTimelineEvent(userId: string, id: string) {
  await assertActivityEventOwned(userId, id);
  const row = await prisma.activityEvent.update({
    where: { id },
    data: { status: "ACTIVE" },
  });
  return mapActivityEventRecord(row);
}

export async function deleteTimelineEvent(userId: string, id: string) {
  await assertActivityEventOwned(userId, id);
  await auditSensitiveMutation(userId, "delete", "timeline.event.delete", "ActivityEvent", id);
  return prisma.activityEvent.delete({ where: { id } });
}

export async function renderTimelineEvent(userId: string, id: string) {
  const row = await prisma.activityEvent.findFirst({
    where: { id, userId },
    select: {
      id: true,
      userId: true,
      profileId: true,
      category: true,
      eventType: true,
      severity: true,
      priority: true,
      visibility: true,
      status: true,
      title: true,
      subtitle: true,
      summary: true,
      descriptionMd: true,
      tagsJson: true,
      sourceType: true,
      sourceId: true,
      relatedObjectsJson: true,
      threadId: true,
      correlationId: true,
      deepLink: true,
      publisher: true,
      schemaVersion: true,
      isFavorite: true,
      metadataJson: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!row) await assertActivityEventOwned(userId, id);
  const event = mapActivityEventRecord(row!);
  return renderActivityEvent(event, JSON.parse(row!.metadataJson || "{}"));
}

export async function paginateTimeline(
  userId: string,
  opts?: { limit?: number; cursor?: string; filters?: TimelineSearchFilters },
) {
  return listTimelineEvents(userId, opts);
}

export async function assertTimelineAccess(userId: string, eventUserId: string) {
  if (userId !== eventUserId) throw new AuthorizationError("OWNERSHIP_MISMATCH");
}
