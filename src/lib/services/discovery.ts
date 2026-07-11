import { prisma } from "@/lib/prisma";
import type {
  DiscoveryFeedType,
  SavedSearchPriority,
  SearchHistoryAction,
} from "@/generated/prisma/client";
import {
  parseDiscoveryFilters,
  applyDiscoveryFilters,
  paginateResults,
  generateFeedSections,
  explainFeedItem,
  expandSemanticQuery,
  computeAnalytics,
  getRecentQueries,
  calculateSearchSuccessRate,
  getFavoriteFilters,
  formatHistoryForExport,
  buildComparisonTable,
  CURATED_COLLECTIONS,
  getCollectionBySlug,
  getPopularSuggestions,
  type DiscoverySearchFilters,
  type FilterableOpportunity,
  type RankedResult,
} from "@/lib/discovery";
import {
  getOpportunityCandidates,
  toRankableInputs,
  rankForUser,
  primaryRankReason,
} from "@/lib/ranking";
import { getActiveProfileForMatching } from "./profile";
import { calculateProfileMatch, opportunityToMatchingInput } from "@/lib/matching";
import { requireProfileScope, whereProfileOwned } from "@/lib/auth/profile-scope";
import {
  createSavedSearch,
  listSavedSearches,
  deleteSavedSearch as deleteCanonicalSavedSearch,
  executeSavedSearch,
  previewSavedSearch,
  duplicateSavedSearch,
} from "@/lib/search";
import { discoveryToCanonicalFilters } from "@/lib/search/filters/opportunity";
import {
  assertSavedSearchOwned,
  assertOpportunityOwned,
  assertCanonicalSavedSearchOwned,
} from "@/lib/auth/ownership";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import { resolveUserId } from "@/lib/auth/scoping";

const CACHE_TTL_MS = 60_000;
const searchCache = new Map<string, { data: unknown; expires: number }>();

function getCached<T>(key: string): T | null {
  const entry = searchCache.get(key);
  if (!entry || Date.now() > entry.expires) {
    searchCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCache(key: string, data: unknown) {
  searchCache.set(key, { data, expires: Date.now() + CACHE_TTL_MS });
}

function toFilterable(
  opp: Awaited<ReturnType<typeof fetchOpportunityCandidates>>[number],
  matchScore = 0
): FilterableOpportunity {
  return {
    id: opp.id,
    title: opp.title,
    summary: opp.summary,
    category: opp.category,
    eligibility: opp.eligibility,
    locationLimits: opp.locationLimits,
    estimatedValue: opp.estimatedValue,
    effortLevel: opp.effortLevel,
    estimatedTimeMinutes: opp.estimatedTimeMinutes,
    riskLevel: opp.riskLevel,
    contractBurden: opp.contractBurden,
    repeatability: opp.repeatability,
    deadline: opp.deadline,
    createdAt: opp.createdAt,
    updatedAt: opp.updatedAt,
    isOfficialSource: opp.isOfficialSource,
    hasVerifiedOrg: opp.hasVerifiedOrg,
    sourceTrustLevel: opp.source?.trustLevel,
    lootScore: opp.score?.totalScore ?? 0,
    matchScore,
  };
}

async function fetchOpportunityCandidates(userId: string, candidateLimit = 250) {
  const { opportunities } = await getOpportunityCandidates({
    userId,
    context: "DISCOVERY",
    candidateLimit,
  });
  return opportunities;
}

export interface DiscoverySearchResult {
  items: (FilterableOpportunity & { ranking: RankedResult; intelligenceScore?: number })[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  semanticExpansion?: ReturnType<typeof expandSemanticQuery>;
  queryId?: string;
  durationMs: number;
}

export async function discoverySearch(
  filters: DiscoverySearchFilters,
  profileId?: string | null
): Promise<DiscoverySearchResult> {
  const start = Date.now();
  const cacheKey = JSON.stringify({ filters, profileId });
  const cached = getCached<DiscoverySearchResult>(cacheKey);
  if (cached) return cached;

  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const profile = await getActiveProfileForMatching(userId);
  const { opportunities: allOpps, linkedSet } = await getOpportunityCandidates({
    userId,
    profileId: pid,
    context: filters.q ? "SEARCH" : "DISCOVERY",
    filters: {
      categories: filters.categories,
      minScore: filters.minScore,
      minValue: filters.minValue,
      maxValue: filters.maxValue,
      legendaryOnly: filters.legendaryOnly,
      q: filters.q,
    },
    candidateLimit: 250,
  });

  let filterable = allOpps.map((opp) => {
    const match = profile
      ? calculateProfileMatch(profile, opportunityToMatchingInput(opp))
      : undefined;
    return toFilterable(opp, match?.matchScore ?? 0);
  });

  filterable = applyDiscoveryFilters(filterable, filters);

  const semanticExpansion = filters.q ? expandSemanticQuery(filters.q) : undefined;

  const rankable = await toRankableInputs(userId, allOpps.filter((o) => filterable.some((f) => f.id === o.id)), linkedSet, filters.q);
  const rankingContext = filters.q ? "SEARCH" as const : "DISCOVERY" as const;
  const ranked = rankForUser({
    userId,
    profileId: pid,
    opportunities: rankable,
    options: { context: rankingContext, query: filters.q },
  });
  const rankMap = new Map(ranked.map((r) => [r.opportunityId, r]));

  const enriched = filterable.map((opp) => {
    const r = rankMap.get(opp.id);
    const ranking: RankedResult = {
      opportunityId: opp.id,
      totalRankScore: r?.rankScore ?? 0,
      factors: r
        ? Object.values(r.factors).filter(Boolean).map((f) => ({
            name: f!.label,
            score: f!.normalized,
            weight: f!.weight,
            explanation: f!.explanation,
          }))
        : [],
      summary: r ? primaryRankReason(r) : "",
      rankBand: r?.rankBand,
      version: r?.version,
    };
    return { ...opp, ranking, intelligenceScore: r?.factors.userPreference.normalized };
  });

  if (!filters.sortBy || filters.sortBy === "relevance" || filters.sortBy === "match") {
    enriched.sort((a, b) => b.ranking.totalRankScore - a.ranking.totalRankScore);
  } else {
    const dir = filters.sortDir === "asc" ? 1 : -1;
    enriched.sort((a, b) => {
      switch (filters.sortBy) {
        case "score":
          return ((a.lootScore ?? 0) - (b.lootScore ?? 0)) * dir;
        case "value":
          return (a.estimatedValue - b.estimatedValue) * dir;
        case "deadline": {
          const ad = a.deadline?.getTime() ?? Infinity;
          const bd = b.deadline?.getTime() ?? Infinity;
          return (ad - bd) * dir;
        }
        case "freshness":
          return (a.updatedAt.getTime() - b.updatedAt.getTime()) * dir;
        case "effort":
          return (a.estimatedTimeMinutes - b.estimatedTimeMinutes) * dir;
        default:
          return (b.ranking.totalRankScore - a.ranking.totalRankScore) * dir;
      }
    });
  }

  const paginated = paginateResults(enriched, filters.page ?? 1, filters.pageSize ?? 24);
  const durationMs = Date.now() - start;

  const queryRecord = await prisma.searchQuery.create({
    data: {
      profileId: pid,
      query: filters.q ?? "",
      filters: JSON.stringify(filters),
      resultCount: paginated.total,
      durationMs,
    },
  });

  if (paginated.items.length > 0) {
    await prisma.searchResult.createMany({
      data: paginated.items.map((item, idx) => ({
        searchQueryId: queryRecord.id,
        opportunityId: item.id,
        rank: idx + 1 + (paginated.page - 1) * paginated.pageSize,
        rankingFactors: JSON.stringify(item.ranking.factors),
      })),
    });
  }

  await recordSearchHistory(pid, filters.q ?? "", filters, paginated.total, "SEARCHED");
  await updateSearchAnalytics(filters, paginated.total);

  const result: DiscoverySearchResult = {
    items: paginated.items,
    total: paginated.total,
    page: paginated.page,
    pageSize: paginated.pageSize,
    totalPages: paginated.totalPages,
    semanticExpansion,
    queryId: queryRecord.id,
    durationMs,
  };

  setCache(cacheKey, result);
  return result;
}

async function recordSearchHistory(
  profileId: string,
  query: string,
  filters: DiscoverySearchFilters,
  resultCount: number,
  action: SearchHistoryAction,
  opportunityId?: string
) {
  await prisma.searchHistory.create({
    data: {
      profileId,
      query,
      filters: JSON.stringify(filters),
      resultCount,
      action,
      opportunityId,
    },
  });
}

async function updateSearchAnalytics(filters: DiscoverySearchFilters, resultCount: number) {
  const analytics = await prisma.searchAnalytics.upsert({
    where: { id: "global" },
    create: { id: "global", totalSearches: 1, avgResultsPerSearch: resultCount },
    update: {},
  });

  const topCategories = JSON.parse(analytics.topCategories || "{}") as Record<string, number>;
  const topQueries = JSON.parse(analytics.topQueries || "{}") as Record<string, number>;
  const topFilters = JSON.parse(analytics.topFilters || "{}") as Record<string, number>;

  if (filters.q) topQueries[filters.q] = (topQueries[filters.q] ?? 0) + 1;
  if (filters.categories) {
    for (const cat of filters.categories) {
      topCategories[cat] = (topCategories[cat] ?? 0) + 1;
    }
  }
  for (const [key, val] of Object.entries(filters)) {
    if (val && key !== "q" && key !== "page" && key !== "pageSize") {
      topFilters[key] = (topFilters[key] ?? 0) + 1;
    }
  }

  const newTotal = analytics.totalSearches + 1;
  const newAvg = (analytics.avgResultsPerSearch * analytics.totalSearches + resultCount) / newTotal;

  await prisma.searchAnalytics.update({
    where: { id: "global" },
    data: {
      totalSearches: newTotal,
      avgResultsPerSearch: newAvg,
      topCategories: JSON.stringify(topCategories),
      topQueries: JSON.stringify(topQueries),
      topFilters: JSON.stringify(topFilters),
    },
  });
}

export async function recordResultInteraction(
  opportunityId: string,
  action: "VIEWED" | "SAVED" | "IGNORED" | "APPLIED",
  query?: string
) {
  const { profileId: pid } = await requireProfileScope();
  await recordSearchHistory(pid, query ?? "", {}, 0, action, opportunityId);

  if (action === "VIEWED") {
    await prisma.searchAnalytics.update({
      where: { id: "global" },
      data: { totalClicks: { increment: 1 } },
    }).catch(() => prisma.searchAnalytics.create({ data: { id: "global", totalClicks: 1 } }));
  }
  if (action === "APPLIED") {
    await prisma.searchAnalytics.update({
      where: { id: "global" },
      data: { totalApplications: { increment: 1 } },
    }).catch(() => prisma.searchAnalytics.create({ data: { id: "global", totalApplications: 1 } }));
  }
}

export async function getDiscoveryDashboard(profileId?: string | null) {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const profile = await getActiveProfileForMatching(userId);

  const [analytics, history, savedSearches, candidateResult] = await Promise.all([
    prisma.searchAnalytics.findUnique({ where: { id: "global" } }),
    prisma.searchHistory.findMany({
      where: whereProfileOwned(pid),
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    listSavedSearches(userId, { profileId: pid, activeOnly: true }),
    getOpportunityCandidates({
      userId,
      profileId: pid,
      context: "DISCOVERY",
      candidateLimit: 250,
    }),
  ]);
  const allOpps = candidateResult.opportunities;
  const linkedSet = candidateResult.linkedSet;

  const filterable = allOpps.map((opp) => {
    const match = profile
      ? calculateProfileMatch(profile, opportunityToMatchingInput(opp))
      : undefined;
    return toFilterable(opp, match?.matchScore ?? 0);
  });

  const favoriteCategories = profile?.preferredCategories ?? [];

  const viewedIds = new Set(
    history.filter((h) => h.action === "VIEWED" && h.opportunityId).map((h) => h.opportunityId!)
  );

  const rankable = await toRankableInputs(userId, allOpps, linkedSet);
  const ranked = rankForUser({
    userId,
    profileId: pid,
    opportunities: rankable,
    options: { context: "DISCOVERY" },
  });
  const rankScoreById = new Map(ranked.map((r) => [r.opportunityId, r.rankScore]));
  const feedSections = generateFeedSections(
    filterable,
    favoriteCategories,
    viewedIds,
    rankScoreById,
  );
  const recentQueries = getRecentQueries(
    history.map((h) => ({
      id: h.id,
      query: h.query,
      filters: JSON.parse(h.filters || "{}"),
      resultCount: h.resultCount,
      action: h.action,
      opportunityId: h.opportunityId,
      createdAt: h.createdAt,
    }))
  );

  const successRate = calculateSearchSuccessRate(
    history.map((h) => ({
      id: h.id,
      query: h.query,
      filters: JSON.parse(h.filters || "{}"),
      resultCount: h.resultCount,
      action: h.action,
      createdAt: h.createdAt,
    }))
  );

  return {
    totalOpportunities: allOpps.length,
    totalSearches: analytics?.totalSearches ?? 0,
    clickThroughRate: analytics?.clickThroughRate ?? 0,
    successRate,
    recentQueries,
    savedSearches,
    feedSections,
    collections: CURATED_COLLECTIONS.slice(0, 12),
    popularSuggestions: getPopularSuggestions(),
  };
}

export async function getCollectionOpportunities(slug: string, profileId?: string | null) {
  const collection = getCollectionBySlug(slug);
  if (!collection) return null;

  const filters: DiscoverySearchFilters = {
    ...collection.filter,
    page: 1,
    pageSize: 48,
  };

  if (slug === "closing-soon") {
    const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    filters.deadlineBefore = twoWeeks.toISOString();
    filters.deadlineAfter = new Date().toISOString();
  }

  const results = await discoverySearch(filters, profileId);
  return { collection, results };
}

export async function saveOpportunitySearch(data: {
  name: string;
  query?: string;
  filters?: DiscoverySearchFilters;
  priority?: SavedSearchPriority;
  notes?: string;
  tags?: string[];
  refreshSchedule?: string;
  profileId?: string;
}) {
  const { userId, profileId } = await requireProfileScope(data.profileId);
  const canonicalFilters = discoveryToCanonicalFilters(data.filters ?? {});
  return createSavedSearch(userId, {
    profileId,
    name: data.name,
    description: data.notes ?? "",
    context: "OPPORTUNITY",
    queryText: data.query,
    filters: canonicalFilters,
    notificationMode: data.refreshSchedule ? "IN_APP" : "NONE",
  });
}

export async function getSavedOpportunitySearches(profileId?: string | null) {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  return listSavedSearches(userId, { profileId: pid, context: "OPPORTUNITY" });
}

export async function deleteSavedOpportunitySearch(id: string) {
  const { userId } = await requireProfileScope();
  await assertCanonicalSavedSearchOwned(userId, id);
  return deleteCanonicalSavedSearch(userId, id);
}

/** @deprecated Use assertCanonicalSavedSearchOwned — legacy OpportunitySavedSearch IDs may still exist */
export async function deleteLegacySavedOpportunitySearch(id: string) {
  const { userId } = await requireProfileScope();
  await assertSavedSearchOwned(userId, id);
  const result = await prisma.opportunitySavedSearch.delete({ where: { id } });
  await auditSensitiveMutation(
    userId,
    "delete",
    "discovery.saved_search.delete",
    "OpportunitySavedSearch",
    id,
  );
  return result;
}

export async function getSearchHistory(profileId?: string | null, limit = 100) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.searchHistory.findMany({
    where: whereProfileOwned(pid),
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function deleteSearchHistory(profileId?: string | null) {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const result = await prisma.searchHistory.deleteMany({ where: whereProfileOwned(pid) });
  await auditSensitiveMutation(
    userId,
    "delete",
    "discovery.search_history.delete",
    "SearchHistory",
    pid,
    { count: result.count },
  );
  return result;
}

export async function exportSearchHistory(profileId?: string | null) {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const entries = await getSearchHistory(pid, 1000);
  await auditSensitiveMutation(
    userId,
    "export",
    "discovery.search_history.export",
    "SearchHistory",
    pid,
    { count: entries.length },
  );
  return formatHistoryForExport(
    entries.map((e) => ({
      id: e.id,
      query: e.query,
      filters: JSON.parse(e.filters || "{}"),
      resultCount: e.resultCount,
      action: e.action,
      opportunityId: e.opportunityId,
      createdAt: e.createdAt,
    }))
  );
}

export async function getSearchAnalyticsSummary() {
  const analytics = await prisma.searchAnalytics.findUnique({ where: { id: "global" } });
  if (!analytics) {
    return computeAnalytics([]);
  }

  const topCategories = Object.entries(JSON.parse(analytics.topCategories || "{}")).map(
    ([category, count]) => ({ category, count: count as number })
  );
  const topQueries = Object.entries(JSON.parse(analytics.topQueries || "{}")).map(
    ([query, count]) => ({ query, count: count as number })
  );
  const topFilters = Object.entries(JSON.parse(analytics.topFilters || "{}")).map(
    ([filter, count]) => ({ filter, count: count as number })
  );

  return {
    totalSearches: analytics.totalSearches,
    totalClicks: analytics.totalClicks,
    clickThroughRate:
      analytics.totalSearches > 0
        ? Math.round((analytics.totalClicks / analytics.totalSearches) * 100) / 100
        : 0,
    abandonmentRate: analytics.abandonmentRate,
    topCategories: topCategories.sort((a, b) => b.count - a.count).slice(0, 10),
    topQueries: topQueries.sort((a, b) => b.count - a.count).slice(0, 10),
    avgSearchToApplyDays: analytics.avgSearchToApplyDays,
    topFilters: topFilters.sort((a, b) => b.count - a.count).slice(0, 10),
  };
}

export async function compareDiscoveryOpportunities(ids: string[]) {
  const userId = await resolveUserId();
  for (const id of ids) {
    await assertOpportunityOwned(userId, id);
  }
  const opps = await prisma.opportunity.findMany({
    where: { id: { in: ids }, userId },
    include: {
      score: true,
      source: true,
      requiredDocuments: true,
      fundingSources: true,
      vaultApplications: true,
    },
  });

  const profile = await getActiveProfileForMatching();
  const comparable = opps.map((opp) => {
    const match = profile
      ? calculateProfileMatch(profile, opportunityToMatchingInput(opp))
      : undefined;
    const timeCost = opp.estimatedTimeMinutes || 60;
    const roiEstimate = timeCost > 0 ? Math.round((opp.estimatedValue / timeCost) * 10) : 0;

    return {
      id: opp.id,
      title: opp.title,
      estimatedValue: opp.estimatedValue,
      estimatedTimeMinutes: opp.estimatedTimeMinutes,
      effortLevel: opp.effortLevel,
      riskLevel: opp.riskLevel,
      deadline: opp.deadline,
      sourceName: opp.source?.name,
      sourceTrustLevel: opp.source?.trustLevel,
      lootScore: opp.score?.totalScore ?? 0,
      matchScore: match?.matchScore ?? 0,
      confidenceScore: undefined,
      roiEstimate,
      requiredDocuments: opp.requiredDocuments.map((d) => d.name),
      eligibility: opp.eligibility,
      projectCompatible: opp.fundingSources.length > 0,
      fundingStackCompatible: opp.fundingSources.length > 0 || opp.vaultApplications.length > 0,
    };
  });

  return buildComparisonTable(comparable);
}

export async function seedDiscoveryData() {
  for (const col of CURATED_COLLECTIONS) {
    await prisma.opportunityCollection.upsert({
      where: { slug: col.slug },
      create: {
        slug: col.slug,
        name: col.name,
        description: col.description,
        icon: col.icon,
      },
      update: {
        name: col.name,
        description: col.description,
      },
    });
  }

  const count = await prisma.canonicalSavedSearch.count({ where: { context: "OPPORTUNITY" } });
  if (count > 0) return;

  const { userId, profileId: pid } = await requireProfileScope();
  await createSavedSearch(userId, {
    profileId: pid,
    name: "Contractor Grants",
    context: "OPPORTUNITY",
    queryText: "business grants contractors",
    filters: discoveryToCanonicalFilters({ categories: ["GRANTS", "BUSINESS_FUNDING"] }),
    notificationMode: "IN_APP",
  });
  await createSavedSearch(userId, {
    profileId: pid,
    name: "HVAC Rebates",
    context: "OPPORTUNITY",
    queryText: "HVAC rebates energy",
    filters: discoveryToCanonicalFilters({ q: "HVAC energy rebate" }),
    notificationMode: "DIGEST",
  });

  await prisma.searchAnalytics.upsert({
    where: { id: "global" },
    create: { id: "global" },
    update: {},
  });
}

export { parseDiscoveryFilters, explainFeedItem };
