import { prisma } from "@/lib/prisma";
import { getRankedOpportunitiesForUser } from "@/lib/ranking";
import type { OpportunityCategory } from "@/generated/prisma/client";
import type { UserRankingResult, RankingBand } from "@/lib/ranking/types";
import { getCommandCenterStats } from "@/lib/services/command-center";
import { getFinancialSummaryForUser } from "@/lib/finance";
import { getVendorIntelligenceSummary } from "./vendors";
import { listBundles } from "./bundles";
import { listCalendarEntries, syncCalendarFromOpportunities } from "./calendar";
import { listPlaybooks } from "./playbooks";
import { BUSINESS_DOMAINS } from "./domains";
import { requireProfileScope } from "@/lib/auth/profile-scope";

export interface EnrichedRankedOpportunity {
  opportunityId: string;
  title: string;
  estimatedValue: number;
  deadline: Date | null;
  category: OpportunityCategory;
  rankScore: number;
  rankBand: RankingBand;
  reason: string;
}

async function enrichRankedItems(
  userId: string,
  items: UserRankingResult[],
): Promise<EnrichedRankedOpportunity[]> {
  if (items.length === 0) return [];
  const ids = items.map((i) => i.opportunityId);
  const opps = await prisma.opportunity.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true, title: true, estimatedValue: true, deadline: true, category: true },
  });
  const map = new Map(opps.map((o) => [o.id, o]));
  return items
    .map((r) => {
      const opp = map.get(r.opportunityId);
      if (!opp) return null;
      return {
        opportunityId: opp.id,
        title: opp.title,
        estimatedValue: opp.estimatedValue,
        deadline: opp.deadline,
        category: opp.category,
        rankScore: r.rankScore,
        rankBand: r.rankBand,
        reason: r.reasons[0] ?? `Rank ${r.rankScore}`,
      } satisfies EnrichedRankedOpportunity;
    })
    .filter((x): x is EnrichedRankedOpportunity => x !== null);
}

export async function getBusinessWealthDashboard(userId: string, profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);

  await syncCalendarFromOpportunities(userId, pid);

  const [
    stats,
    ranked,
    financial,
    vendors,
    bundles,
    calendar,
    playbooks,
    promotions,
    contractsClosing,
  ] = await Promise.all([
    getCommandCenterStats(userId),
    getRankedOpportunitiesForUser({
      userId,
      profileId: pid,
      context: "BUSINESS_WEALTH",
      limit: 15,
      filters: {
        categories: ["GRANTS", "REBATES", "BUSINESS_FUNDING", "CONTRACTOR_SUPPLIES", "TOOLS_EQUIPMENT", "TAX_CREDITS"],
      },
    }),
    getFinancialSummaryForUser(userId).catch(() => null),
    getVendorIntelligenceSummary(userId, pid),
    listBundles(userId, pid),
    listCalendarEntries(userId, { profileId: pid }),
    listPlaybooks(),
    prisma.vendorPromotion.findMany({
      where: { userId, isActive: true },
      orderBy: { expiresAt: "asc" },
      take: 10,
    }),
    prisma.opportunity.findMany({
      where: {
        userId,
        category: { in: ["BUSINESS_FUNDING", "GRANTS"] },
        deadline: { gte: new Date(), lte: new Date(Date.now() + 30 * 86400000) },
      },
      select: { id: true, title: true, deadline: true, estimatedValue: true },
      take: 10,
      orderBy: { deadline: "asc" },
    }),
  ]);

  const enrichedRanked = await enrichRankedItems(userId, ranked.items);

  const profile = pid
    ? await prisma.userProfile.findFirst({ where: { id: pid, userId } })
    : null;

  return {
    version: "business-wealth-v1",
    profileType: profile?.profileType ?? "PERSONAL",
    moneyAvailable: {
      estimatedPotential: stats.estimatedPotential,
      confirmedNetBenefit: financial ? Number(financial.confirmedNetBenefit) : 0,
      activeApplications: stats.activeApplications,
    },
    contractsClosingSoon: contractsClosing,
    supplierPromotions: promotions,
    rebatesAndIncentives: enrichedRanked,
    topOpportunities: enrichedRanked,
    governmentOpportunities: enrichedRanked.slice(0, 5),
    equipmentDeals: await prisma.opportunity.findMany({
      where: { userId, category: { in: ["TOOLS_EQUIPMENT", "VEHICLES_TRAILERS", "AUCTIONS"] } },
      select: { id: true, title: true, estimatedValue: true, deadline: true },
      take: 8,
      orderBy: { estimatedValue: "desc" },
    }),
    fleetSavings: await prisma.opportunity.findMany({
      where: { userId, category: { in: ["VEHICLES_TRAILERS", "REBATES", "DISCOUNTS"] } },
      select: { id: true, title: true, estimatedValue: true },
      take: 5,
      orderBy: { updatedAt: "desc" },
    }),
    businessHealth: {
      successRate: stats.successRate,
      legendary: stats.legendary,
      expiringSoon: stats.expiringSoon,
    },
    cashOpportunities: enrichedRanked.slice(0, 5),
    upcomingDeadlines: calendar.slice(0, 10),
    vendors,
    bundles: bundles.slice(0, 5),
    playbooks,
    domains: Object.entries(BUSINESS_DOMAINS).map(([key, meta]) => ({
      domain: key,
      label: meta.label,
      description: meta.description,
    })),
  };
}
