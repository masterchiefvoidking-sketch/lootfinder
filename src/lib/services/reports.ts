import { prisma } from "@/lib/prisma";
import { resolveUserId } from "@/lib/auth/scoping";
import {
  listSavedSearches,
  createSavedSearch,
  deleteSavedSearch,
} from "@/lib/search";
import { discoveryToCanonicalFilters } from "@/lib/search/filters/opportunity";
import type { DiscoverySearchFilters } from "@/lib/discovery/types";
import { EFFORT_TIME_MINUTES } from "@/lib/command-center/constants";
import {
  getFinancialSummaryForUser,
  minorToDollars,
  calculateReturnPerHour,
  loadFinancialValues,
} from "@/lib/finance";

export async function generateReports(userId: string) {
  const [opportunities, timeline, sources, summary, values] = await Promise.all([
    prisma.opportunity.findMany({
      where: { userId },
      include: { score: true, savedLoot: true, source: true },
    }),
    prisma.timelineEvent.findMany({
      where: { type: { in: ["APPLICATION_SUBMITTED", "WON", "STATUS_CHANGED"] } },
    }),
    prisma.source.findMany({ include: { opportunities: { include: { savedLoot: true, score: true } } } }),
    getFinancialSummaryForUser(userId),
    loadFinancialValues({ userId }),
  ]);

  const submitted = timeline.filter((t) => t.type === "APPLICATION_SUBMITTED").length;
  const won = opportunities.filter((o) => o.savedLoot?.status === "WON");
  const moneyWonConfirmed = minorToDollars(summary.confirmedMoneyReceived);
  const scores = opportunities.map((o) => o.score?.totalScore ?? 0).filter(Boolean);
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

  const byCategory: Record<string, { count: number; totalValue: number; won: number }> = {};
  for (const o of opportunities) {
    const cat = o.category;
    if (!byCategory[cat]) byCategory[cat] = { count: 0, totalValue: 0, won: 0 };
    byCategory[cat].count++;
    byCategory[cat].totalValue += o.estimatedValue;
    if (o.savedLoot?.status === "WON") byCategory[cat].won++;
  }

  const sourcePerformance = sources.map((s) => ({
    name: s.name,
    count: s.opportunities.length,
    avgScore:
      s.opportunities.length > 0
        ? Math.round(
            s.opportunities.reduce((sum, o) => sum + (o.score?.totalScore ?? 0), 0) /
              s.opportunities.length
          )
        : 0,
    won: s.opportunities.filter((o) => o.savedLoot?.status === "WON").length,
  }));

  const timeInvested = opportunities.reduce((sum, o) => {
    const mins = o.estimatedTimeMinutes || EFFORT_TIME_MINUTES[o.effortLevel] || 60;
    return sum + mins;
  }, 0);

  const closed = opportunities.filter((o) =>
    o.savedLoot && ["WON", "LOST"].includes(o.savedLoot.status)
  );
  const successRate = closed.length
    ? Math.round((won.length / closed.length) * 100)
    : 0;

  const confirmedRph = calculateReturnPerHour(values, summary.hoursInvested, "confirmed");
  const confirmedRoi = summary.confirmedRoiPercent;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);

  const monthly = opportunities.filter((o) => o.createdAt >= monthStart);
  const yearly = opportunities.filter((o) => o.createdAt >= yearStart);

  return {
    applicationsSubmitted: submitted,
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
      added: monthly.length,
      won: monthly.filter((o) => o.savedLoot?.status === "WON").length,
      value: monthly.reduce((s, o) => s + o.estimatedValue, 0),
      confirmedValue: minorToDollars(summary.confirmedNetBenefit),
    },
    yearlySummary: {
      added: yearly.length,
      won: yearly.filter((o) => o.savedLoot?.status === "WON").length,
      value: yearly.reduce((s, o) => s + o.estimatedValue, 0),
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
