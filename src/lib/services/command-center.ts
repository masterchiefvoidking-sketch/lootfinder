import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { OpportunitySearchFilters } from "@/lib/command-center/filters";
import { EFFORT_TIME_MINUTES } from "@/lib/command-center/constants";
import {
  getOpportunityCandidates,
  toRankableInputs,
  rankForUser,
  mergeRankingOntoItems,
} from "@/lib/ranking";
import { getActiveProfileForMatching } from "./profile";
import { calculateProfileMatch, opportunityToMatchingInput } from "@/lib/matching";
import type { ProfileMatchResult } from "@/lib/matching";

const opportunityInclude = {
  score: true,
  riskFlags: true,
  savedLoot: true,
  source: true,
  tags: true,
  analyses: { orderBy: { createdAt: "desc" as const }, take: 1 },
  opportunityVerification: true,
} satisfies Prisma.OpportunityInclude;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfWeek() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d;
}

export function buildWhereClause(
  filters: OpportunitySearchFilters,
  userId: string,
): Prisma.OpportunityWhereInput {
  const and: Prisma.OpportunityWhereInput[] = [{ userId }];

  if (filters.q) {
    const q = filters.q.trim();
    and.push({
      OR: [
        { title: { contains: q } },
        { summary: { contains: q } },
        { eligibility: { contains: q } },
        { locationLimits: { contains: q } },
      ],
    });
  }

  if (filters.category) and.push({ category: filters.category });
  if (filters.categories?.length) and.push({ category: { in: filters.categories } });
  if (filters.sourceId) and.push({ sourceId: filters.sourceId });
  if (filters.location) and.push({ locationLimits: { contains: filters.location } });
  if (filters.minValue != null) and.push({ estimatedValue: { gte: filters.minValue } });
  if (filters.maxValue != null) and.push({ estimatedValue: { lte: filters.maxValue } });
  if (filters.riskLevel) and.push({ riskLevel: filters.riskLevel });
  if (filters.status) and.push({ savedLoot: { status: filters.status } });
  if (filters.statuses?.length) and.push({ savedLoot: { status: { in: filters.statuses } } });
  if (filters.minScore != null) and.push({ score: { totalScore: { gte: filters.minScore } } });
  if (filters.legendaryOnly) and.push({ score: { totalScore: { gte: 90 } } });
  if (filters.localOnly) {
    and.push({
      OR: [
        { locationLimits: { contains: "local" } },
        { locationLimits: { contains: "pickup" } },
      ],
    });
  }
  if (filters.nationalOnly) {
    and.push({
      OR: [
        { locationLimits: { contains: "nationwide" } },
        { locationLimits: { contains: "United States" } },
        { locationLimits: { contains: "online" } },
      ],
    });
  }
  if (filters.noContracts) and.push({ contractBurden: { lte: 2 } });
  if (filters.under15Min) and.push({ effortLevel: "MINIMAL" });
  if (filters.expiresThisWeek) {
    and.push({ deadline: { gte: new Date(), lte: endOfWeek() } });
  }
  if (filters.newToday) {
    and.push({ createdAt: { gte: startOfToday() } });
  }
  if (filters.deadlineBefore) {
    and.push({ deadline: { lte: new Date(filters.deadlineBefore) } });
  }
  if (filters.deadlineAfter) {
    and.push({ deadline: { gte: new Date(filters.deadlineAfter) } });
  }
  if (filters.tags?.length) {
    and.push({ tags: { some: { name: { in: filters.tags.map((t) => t.toLowerCase()) } } } });
  }

  return and.length ? { AND: and } : {};
}

export type OpportunityListItem = Awaited<ReturnType<typeof searchOpportunities>>["items"][number];

export async function searchOpportunities(
  userId: string,
  filters: OpportunitySearchFilters = {},
) {
  const page = filters.page ?? 1;
  const pageSize = Math.min(filters.pageSize ?? 24, 100);
  const where = buildWhereClause(filters, userId);

  const [total, opportunities, profile] = await Promise.all([
    prisma.opportunity.count({ where }),
    prisma.opportunity.findMany({
      where,
      include: opportunityInclude,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: "desc" },
    }),
    getActiveProfileForMatching(userId),
  ]);

  const withMatch = opportunities.map((opp) => {
    let profileMatch: ProfileMatchResult | undefined;
    if (profile) {
      profileMatch = calculateProfileMatch(profile, opportunityToMatchingInput(opp));
    }
    return { ...opp, profileMatch };
  });

  const useCanonicalRank = !filters.sortBy || filters.sortBy === "match";
  if (useCanonicalRank) {
    const { linkedSet } = await getOpportunityCandidates({
      userId,
      context: "COMMAND_CENTER",
      candidateLimit: pageSize,
    });
    const rankable = await toRankableInputs(userId, opportunities, linkedSet);
    const ranked = rankForUser({
      userId,
      opportunities: rankable,
      options: { context: "COMMAND_CENTER", query: filters.q },
    });
    const merged = mergeRankingOntoItems(withMatch, ranked);
    return {
      items: merged.map((item) => ({
        ...item,
        intelligenceScore: item.ranking.factors.userPreference.normalized,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  const sorted = [...withMatch].sort((a, b) => {
    const dir = filters.sortDir === "asc" ? 1 : -1;
    switch (filters.sortBy) {
      case "score":
        return ((a.score?.totalScore ?? 0) - (b.score?.totalScore ?? 0)) * dir;
      case "value":
        return (a.estimatedValue - b.estimatedValue) * dir;
      case "deadline": {
        const ad = a.deadline?.getTime() ?? Infinity;
        const bd = b.deadline?.getTime() ?? Infinity;
        return (ad - bd) * dir;
      }
      case "created":
        return (a.createdAt.getTime() - b.createdAt.getTime()) * dir;
      default:
        return 0;
    }
  });

  return {
    items: sorted,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getCommandCenterStats(userId: string) {
  const today = startOfToday();
  const weekEnd = endOfWeek();

  const [
    total,
    newToday,
    legendary,
    expiringSoon,
    activeApplications,
    opportunities,
    wonLoot,
    scores,
  ] = await Promise.all([
    prisma.opportunity.count({ where: { userId } }),
    prisma.opportunity.count({ where: { userId, createdAt: { gte: today } } }),
    prisma.opportunity.count({ where: { userId, score: { totalScore: { gte: 90 } } } }),
    prisma.opportunity.count({
      where: { userId, deadline: { gte: new Date(), lte: weekEnd } },
    }),
    prisma.savedLoot.count({
      where: { userId, status: { in: ["APPLYING", "WAITING", "RESEARCHING"] } },
    }),
    prisma.opportunity.findMany({
      where: { userId },
      include: { score: true, savedLoot: true },
    }),
    prisma.savedLoot.findMany({
      where: { userId, status: "WON" },
      include: { opportunity: true },
    }),
    prisma.opportunityScore.findMany({
      where: { opportunity: { userId } },
      select: { totalScore: true, easeScore: true },
    }),
  ]);

  const activeOpps = opportunities.filter(
    (o) => o.savedLoot && !["WON", "LOST", "ARCHIVED"].includes(o.savedLoot.status)
  );
  const estimatedPotential = activeOpps.reduce((s, o) => s + o.estimatedValue, 0);
  const totalWonValue = wonLoot.reduce((s, w) => s + w.opportunity.estimatedValue, 0);
  const avgScore = scores.length
    ? Math.round(scores.reduce((s, x) => s + x.totalScore, 0) / scores.length)
    : 0;
  const avgEffort = scores.length
    ? Math.round(scores.reduce((s, x) => s + x.easeScore, 0) / scores.length)
    : 0;

  const closed = opportunities.filter((o) =>
    o.savedLoot && ["WON", "LOST"].includes(o.savedLoot.status)
  );
  const won = closed.filter((o) => o.savedLoot?.status === "WON").length;
  const successRate = closed.length ? Math.round((won / closed.length) * 100) : 0;

  return {
    total,
    newToday,
    legendary,
    expiringSoon,
    activeApplications,
    estimatedPotential,
    totalWonValue,
    avgScore,
    avgEffort,
    successRate,
  };
}

export async function getPipelineBoard(userId: string) {
  const opportunities = await prisma.opportunity.findMany({
    where: { userId },
    include: opportunityInclude,
    orderBy: { updatedAt: "desc" },
  });

  const profile = await getActiveProfileForMatching(userId);
  return opportunities.map((opp) => ({
    ...opp,
    profileMatch: profile
      ? calculateProfileMatch(profile, opportunityToMatchingInput(opp))
      : undefined,
  }));
}

export function estimateTimeMinutes(effortLevel: string, custom?: number): number {
  if (custom && custom > 0) return custom;
  return EFFORT_TIME_MINUTES[effortLevel] ?? 60;
}

export async function getRelatedOpportunities(
  opportunityId: string,
  category: string,
  userId: string,
  limit = 5,
) {
  return prisma.opportunity.findMany({
    where: { userId, category: category as never, id: { not: opportunityId } },
    include: opportunityInclude,
    take: limit,
    orderBy: { score: { totalScore: "desc" } },
  });
}

export async function getCalendarEvents(userId: string, month?: Date) {
  const base = month ?? new Date();
  const start = new Date(base.getFullYear(), base.getMonth(), 1);
  const end = new Date(base.getFullYear(), base.getMonth() + 1, 0, 23, 59, 59);

  const [deadlines, reminders] = await Promise.all([
    prisma.opportunity.findMany({
      where: { userId, deadline: { gte: start, lte: end } },
      select: {
        id: true,
        title: true,
        category: true,
        deadline: true,
        estimatedValue: true,
      },
    }),
    prisma.reminder.findMany({
      where: {
        isCompleted: false,
        dueAt: { gte: start, lte: end },
        opportunity: { userId },
      },
      include: { opportunity: { select: { id: true, title: true, category: true } } },
    }),
  ]);

  return {
    deadlines: deadlines.map((d) => ({
      id: d.id,
      title: d.title,
      date: d.deadline!,
      type: "deadline" as const,
      category: d.category,
      value: d.estimatedValue,
    })),
    reminders: reminders.map((r) => ({
      id: r.id,
      title: r.title,
      date: r.dueAt,
      type: "reminder" as const,
      opportunityId: r.opportunityId,
      opportunityTitle: r.opportunity?.title,
      category: r.opportunity?.category,
    })),
  };
}
