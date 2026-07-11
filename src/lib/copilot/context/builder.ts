import type { AuthContext } from "@/lib/auth/types";
import { getCommandCenterStats } from "@/lib/services/command-center";
import { getRankedOpportunitiesForUser } from "@/lib/ranking";
import { primaryRankReason } from "@/lib/ranking/explain";
import { countUnreadNotifications } from "@/lib/notifications";
import { listTimelineEvents } from "@/lib/timeline/service";
import { listSavedSearches } from "@/lib/search/saved-search-service";
import { getFinancialSummaryForUser } from "@/lib/finance";
import { getPlannerProjects } from "@/lib/services/planner";
import { prisma } from "@/lib/prisma";
import { COPILOT_VERSION, type CopilotContext } from "../types";

function daysUntil(date: Date | null): number | null {
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}

/** Canonical context builder — owned data only. */
export async function buildCopilotContext(ctx: AuthContext): Promise<CopilotContext> {
  const { userId, profileId } = ctx;

  const [
    stats,
    ranked,
    unread,
    timeline,
    savedSearches,
    financial,
    projects,
    connectors,
    verificationIssues,
    expiring,
  ] = await Promise.all([
    getCommandCenterStats(userId),
    getRankedOpportunitiesForUser({ userId, profileId, context: "DASHBOARD", limit: 10 }),
    countUnreadNotifications(userId),
    listTimelineEvents(userId, { limit: 8 }),
    listSavedSearches(userId),
    getFinancialSummaryForUser(userId).catch(() => null),
    profileId ? getPlannerProjects(profileId).catch(() => []) : Promise.resolve([]),
    prisma.connector.findMany({
      where: { userId },
      select: { id: true, name: true, status: true, healthScore: true },
      take: 20,
    }),
    prisma.evidenceRecord.count({
      where: { opportunity: { userId }, confidence: { lt: 50 } },
    }),
    prisma.opportunity.findMany({
      where: {
        userId,
        deadline: { lte: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), gte: new Date() },
        savedLoot: { status: { notIn: ["WON", "LOST", "ARCHIVED"] } },
      },
      select: { id: true, title: true, deadline: true },
      take: 10,
      orderBy: { deadline: "asc" },
    }),
  ]);

  const oppIds = ranked.items.map((r) => r.opportunityId);
  const titles = oppIds.length
    ? await prisma.opportunity.findMany({
        where: { id: { in: oppIds }, userId },
        select: { id: true, title: true },
      })
    : [];
  const titleMap = new Map(titles.map((t) => [t.id, t.title]));

  const connectorIssues = connectors
    .filter((c) => c.status === "ERROR" || c.status === "DISABLED" || (c.healthScore ?? 100) < 50)
    .map((c) => ({ id: c.id, name: c.name, status: c.status }));

  const projectsAtRisk = projects
    .filter((p) => {
      const tasks = (p as { tasks?: Array<{ status: string; dueDate: Date | null }> }).tasks ?? [];
      return tasks.some(
        (t) => t.status !== "DONE" && t.dueDate && t.dueDate < new Date(),
      );
    })
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      reason: "Has overdue tasks",
    }));

  return {
    userId,
    profileId,
    email: ctx.email,
    role: ctx.role,
    generatedAt: new Date().toISOString(),
    version: COPILOT_VERSION,
    stats: {
      totalOpportunities: stats.total,
      legendaryCount: stats.legendary,
      expiringCount: stats.expiringSoon,
      wonValue: stats.totalWonValue,
      successRate: stats.successRate,
    },
    topPriorities: ranked.items.slice(0, 5).map((r) => ({
      id: r.opportunityId,
      title: titleMap.get(r.opportunityId) ?? r.opportunityId,
      rankScore: r.rankScore,
      reason: primaryRankReason(r),
    })),
    expiringSoon: expiring.map((o) => ({
      id: o.id,
      title: o.title,
      daysUntil: daysUntil(o.deadline),
    })),
    unreadNotifications: unread,
    connectorIssues,
    verificationIssues,
    projectsAtRisk,
    financialSummary: financial
      ? {
          totalValueMinor: Number(financial.confirmedNetBenefit),
          pendingMinor: Number(financial.expectedValue),
          currency: financial.currency,
        }
      : null,
    recentTimeline: timeline.items.map((e) => ({
      id: e.id,
      title: e.title,
      createdAt: e.createdAt.toISOString(),
    })),
    savedSearchCount: savedSearches.length,
  };
}
