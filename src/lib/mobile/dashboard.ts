import { prisma } from "@/lib/prisma";
import { getRankedOpportunitiesForUser } from "@/lib/ranking";
import { listFieldCaptures } from "@/lib/business/field-capture";
import { listCalendarEntries } from "@/lib/business/calendar";
import { requireProfileScope } from "@/lib/auth/profile-scope";
import type { FieldDashboardData } from "./types";
import { MOBILE_VERSION } from "./types";

export async function getFieldDashboardForUser(
  userId: string,
  profileId?: string | null,
): Promise<Omit<FieldDashboardData, "sync">> {
  const { profileId: pid } = await requireProfileScope(profileId);

  const [ranked, calendar, captures, tasks] = await Promise.all([
    getRankedOpportunitiesForUser({
      userId,
      profileId: pid,
      context: "DASHBOARD",
      limit: 5,
    }),
    listCalendarEntries(userId, { profileId: pid }),
    listFieldCaptures(userId, 10),
    prisma.projectTask.findMany({
      where: { project: { userId }, status: { not: "COMPLETED" } },
      select: { id: true, title: true, projectId: true },
      take: 8,
      orderBy: { dueDate: "asc" },
    }),
  ]);

  const oppIds = ranked.items.map((r) => r.opportunityId);
  const opps = oppIds.length
    ? await prisma.opportunity.findMany({
        where: { userId, id: { in: oppIds } },
        select: { id: true, title: true },
      })
    : [];
  const oppMap = new Map(opps.map((o) => [o.id, o]));

  return {
    version: MOBILE_VERSION,
    todayPriorities: ranked.items.slice(0, 5).map((r) => ({
      id: r.opportunityId,
      title: oppMap.get(r.opportunityId)?.title ?? "Opportunity",
      reason: r.reasons[0] ?? `Rank ${r.rankScore}`,
      href: `/opportunities/${r.opportunityId}`,
    })),
    expiringDeadlines: calendar.slice(0, 8).map((e) => ({
      id: e.id,
      title: e.title,
      dueAt: e.dueAt.toISOString(),
    })),
    openTasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      projectId: t.projectId,
    })),
    recentCaptures: captures.map((c) => ({
      id: c.id,
      title: c.title,
      captureType: c.captureType,
      syncStatus: c.syncStatus,
    })),
    nearbyHints: [],
    quickActionCount: 9,
  };
}
