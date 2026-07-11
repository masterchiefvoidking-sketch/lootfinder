import { prisma } from "@/lib/prisma";
import { resolveUserId } from "@/lib/auth/scoping";
import {
  listSavedSearches,
  createSavedSearch,
  deleteSavedSearch,
} from "@/lib/search";
import { discoveryToCanonicalFilters } from "@/lib/search/filters/opportunity";
import type { DiscoverySearchFilters } from "@/lib/discovery/types";
import {
  getFinancialSummaryForUser,
  minorToDollars,
  calculateReturnPerHour,
  loadFinancialValues,
} from "@/lib/finance";

export async function generateReports(userId: string) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);

  const [
    totalOpps,
    submittedCount,
    wonCount,
    lostCount,
    avgScoreAgg,
    categoryGroups,
    sourceGroups,
    timeAgg,
    monthlyCount,
    yearlyCount,
    monthlyWon,
    yearlyWon,
    monthlyValue,
    yearlyValue,
    summary,
    values,
  ] = await Promise.all([
    prisma.opportunity.count({ where: { userId } }),
    prisma.activityEvent.count({
      where: {
        userId,
        eventType: { in: ["legacy.opportunity.application_submitted", "funding.application.submitted"] },
      },
    }),
    prisma.savedLoot.count({ where: { userId, status: "WON" } }),
    prisma.savedLoot.count({ where: { userId, status: "LOST" } }),
    prisma.opportunityScore.aggregate({
      where: { opportunity: { userId } },
      _avg: { totalScore: true },
    }),
    prisma.opportunity.groupBy({
      by: ["category"],
      where: { userId },
      _count: { _all: true },
      _sum: { estimatedValue: true },
    }),
    prisma.source.findMany({
      where: { opportunities: { some: { userId } } },
      select: {
        name: true,
        _count: { select: { opportunities: { where: { userId } } } },
        opportunities: {
          where: { userId },
          select: {
            estimatedValue: true,
            score: { select: { totalScore: true } },
            savedLoot: { select: { status: true } },
          },
          take: 500,
        },
      },
      take: 50,
    }),
    prisma.opportunity.aggregate({
      where: { userId },
      _sum: { estimatedTimeMinutes: true },
    }),
    prisma.opportunity.count({ where: { userId, createdAt: { gte: monthStart } } }),
    prisma.opportunity.count({ where: { userId, createdAt: { gte: yearStart } } }),
    prisma.opportunity.count({
      where: { userId, createdAt: { gte: monthStart }, savedLoot: { status: "WON" } },
    }),
    prisma.opportunity.count({
      where: { userId, createdAt: { gte: yearStart }, savedLoot: { status: "WON" } },
    }),
    prisma.opportunity.aggregate({
      where: { userId, createdAt: { gte: monthStart } },
      _sum: { estimatedValue: true },
    }),
    prisma.opportunity.aggregate({
      where: { userId, createdAt: { gte: yearStart } },
      _sum: { estimatedValue: true },
    }),
    getFinancialSummaryForUser(userId),
    loadFinancialValues({ userId }),
  ]);

  const moneyWonConfirmed = minorToDollars(summary.confirmedMoneyReceived);
  const avgScore = Math.round(avgScoreAgg._avg.totalScore ?? 0);
  const closed = wonCount + lostCount;
  const successRate = closed ? Math.round((wonCount / closed) * 100) : 0;

  const byCategory: Record<string, { count: number; totalValue: number; won: number }> = {};
  for (const row of categoryGroups) {
    byCategory[row.category] = {
      count: row._count._all,
      totalValue: row._sum.estimatedValue ?? 0,
      won: 0,
    };
  }
  const wonByCategory = await prisma.opportunity.groupBy({
    by: ["category"],
    where: { userId, savedLoot: { status: "WON" } },
    _count: { _all: true },
  });
  for (const row of wonByCategory) {
    if (byCategory[row.category]) byCategory[row.category].won = row._count._all;
  }

  const sourcePerformance = sourceGroups.map((s) => {
    const opps = s.opportunities;
    return {
      name: s.name,
      count: s._count.opportunities,
      avgScore:
        opps.length > 0
          ? Math.round(opps.reduce((sum, o) => sum + (o.score?.totalScore ?? 0), 0) / opps.length)
          : 0,
      won: opps.filter((o) => o.savedLoot?.status === "WON").length,
    };
  });

  const timeInvested =
    timeAgg._sum.estimatedTimeMinutes ??
    totalOpps * 60;

  const confirmedRph = calculateReturnPerHour(values, summary.hoursInvested, "confirmed");
  const confirmedRoi = summary.confirmedRoiPercent;

  return {
    applicationsSubmitted: submittedCount,
    moneyWon: moneyWonConfirmed,
    moneyWonEstimatedPipeline: minorToDollars(summary.estimatedPotentialValue),
    confirmedNetBenefit: minorToDollars(summary.confirmedNetBenefit),
    financialVersion: summary.version,
    avgScore,
    sourcePerformance,
    categoryPerformance: Object.entries(byCategory).map(([category, data]) => ({
      category,
      ...data,
    })),
    timeInvestedMinutes: timeInvested,
    confirmedRoi,
    estimatedRoi: summary.estimatedRoiPercent,
    returnPerHour: confirmedRph.amountMinorPerHour
      ? minorToDollars(confirmedRph.amountMinorPerHour)
      : null,
    successRate,
    monthlySummary: {
      added: monthlyCount,
      won: monthlyWon,
      value: monthlyValue._sum.estimatedValue ?? 0,
      confirmedValue: minorToDollars(summary.confirmedNetBenefit),
    },
    yearlySummary: {
      added: yearlyCount,
      won: yearlyWon,
      value: yearlyValue._sum.estimatedValue ?? 0,
    },
  };
}

export async function getSavedFilters(userId?: string) {
  const uid = userId ?? (await resolveUserId());
  return listSavedSearches(uid, { context: "DISCOVERY" });
}

export async function saveOpportunityFilter(
  name: string,
  filters: Record<string, unknown>,
  userId?: string,
) {
  const uid = userId ?? (await resolveUserId());
  const canonicalFilters = discoveryToCanonicalFilters(filters as DiscoverySearchFilters);
  return createSavedSearch(uid, {
    name,
    context: "DISCOVERY",
    filters: canonicalFilters,
  });
}

export async function deleteSavedFilter(id: string, userId?: string) {
  const uid = userId ?? (await resolveUserId());
  return deleteSavedSearch(uid, id);
}
