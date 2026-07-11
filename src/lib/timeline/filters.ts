import type { Prisma } from "@/generated/prisma/client";
import type { TimelineSearchFilters } from "./types";

export function buildActivityWhere(
  userId: string,
  filters?: TimelineSearchFilters,
): Prisma.ActivityEventWhereInput {
  const and: Prisma.ActivityEventWhereInput[] = [
    { userId },
    { visibility: { in: ["USER", "PROFILE"] } },
  ];

  if (filters?.category) and.push({ category: filters.category });
  if (filters?.severity) and.push({ severity: filters.severity });
  if (filters?.status) and.push({ status: filters.status });
  if (filters?.eventType) and.push({ eventType: filters.eventType });
  if (filters?.correlationId) and.push({ correlationId: filters.correlationId });
  if (filters?.threadId) and.push({ threadId: filters.threadId });
  if (filters?.sourceType) and.push({ sourceType: filters.sourceType });
  if (filters?.sourceId) and.push({ sourceId: filters.sourceId });
  if (filters?.favoritesOnly) and.push({ isFavorite: true });
  if (filters?.pinnedOnly) and.push({ status: "PINNED" });
  if (filters?.from) and.push({ createdAt: { gte: filters.from } });
  if (filters?.to) and.push({ createdAt: { lte: filters.to } });
  if (filters?.q?.trim()) {
    const q = filters.q.trim();
    and.push({
      OR: [
        { title: { contains: q } },
        { summary: { contains: q } },
        { subtitle: { contains: q } },
        { tagsJson: { contains: q } },
      ],
    });
  }

  return { AND: and };
}
