import { prisma } from "@/lib/prisma";
import type { BusinessCalendarEntryType } from "@/generated/prisma/client";
import { requireProfileScope } from "@/lib/auth/profile-scope";

export async function listCalendarEntries(
  userId: string,
  opts?: { from?: Date; to?: Date; profileId?: string | null },
) {
  const { profileId } = await requireProfileScope(opts?.profileId);
  const from = opts?.from ?? new Date();
  const to = opts?.to ?? new Date(Date.now() + 90 * 86400000);
  return prisma.businessCalendarEntry.findMany({
    where: {
      userId,
      ...(profileId ? { profileId } : {}),
      dueAt: { gte: from, lte: to },
    },
    orderBy: { dueAt: "asc" },
    take: 100,
  });
}

export async function syncCalendarFromOpportunities(userId: string, profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const opps = await prisma.opportunity.findMany({
    where: {
      userId,
      deadline: { not: null, gte: new Date() },
      OR: [
        { savedLoot: null },
        { savedLoot: { status: { notIn: ["WON", "LOST", "ARCHIVED"] } } },
      ],
    },
    select: { id: true, title: true, deadline: true },
    take: 50,
  });

  let created = 0;
  for (const opp of opps) {
    if (!opp.deadline) continue;
    const exists = await prisma.businessCalendarEntry.findFirst({
      where: { userId, opportunityId: opp.id, entryType: "APPLICATION_DEADLINE" },
    });
    if (!exists) {
      await prisma.businessCalendarEntry.create({
        data: {
          userId,
          profileId: pid,
          entryType: "APPLICATION_DEADLINE",
          title: `Deadline: ${opp.title}`,
          dueAt: opp.deadline,
          opportunityId: opp.id,
        },
      });
      created++;
    }
  }
  return { created, total: opps.length };
}

export async function createCalendarEntry(
  userId: string,
  data: {
    entryType: BusinessCalendarEntryType;
    title: string;
    dueAt: Date;
    opportunityId?: string;
    projectId?: string;
    notes?: string;
    profileId?: string | null;
  },
) {
  const { profileId } = await requireProfileScope(data.profileId);
  return prisma.businessCalendarEntry.create({
    data: {
      userId,
      profileId,
      entryType: data.entryType,
      title: data.title,
      dueAt: data.dueAt,
      opportunityId: data.opportunityId,
      projectId: data.projectId,
      notes: data.notes ?? "",
    },
  });
}
