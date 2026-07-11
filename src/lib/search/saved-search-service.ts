import { prisma } from "@/lib/prisma";
import {
  assertProfileOwned,
  assertCanonicalSavedSearchOwned,
} from "@/lib/auth/ownership";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import { getRankedOpportunitiesForUser } from "@/lib/ranking";
import type { SearchContext } from "@/generated/prisma/client";
import type {
  CanonicalSavedSearchRecord,
  ExecuteSavedSearchResult,
  SearchExecutionRecord,
  SearchFilterDefinition,
  SearchSortDefinition,
} from "./types";
import { DEFAULT_SORT, emptyFilters } from "./types";
import { parseFilters, parseFiltersJson, parseSort } from "./schema";
import { serializeFilters, serializeSort, dedupeKey } from "./serialize";
import { canonicalToDiscoveryFilters } from "./filters/opportunity";
import { buildOpportunityWhere } from "./filters/opportunity";
import { FILTER_SCHEMA_VERSION, SAVED_SEARCH_VERSION } from "./version";
import { migrateLegacySavedSearchesForUser } from "./migrate";
import { PERF_LIMITS } from "@/lib/performance";

function mapRecord(row: {
  id: string;
  userId: string;
  profileId: string | null;
  name: string;
  description: string;
  context: SearchContext;
  queryText: string;
  filtersJson: string;
  sortJson: string;
  isActive: boolean;
  includeInDiscovery: boolean;
  notificationMode: CanonicalSavedSearchRecord["notificationMode"];
  lastExecutedAt: Date | null;
  lastSuccessfulAt: Date | null;
  lastResultCount: number | null;
  nextReviewAt: Date | null;
  migrationWarning: string;
  createdAt: Date;
  updatedAt: Date;
}): CanonicalSavedSearchRecord {
  return {
    id: row.id,
    userId: row.userId,
    profileId: row.profileId,
    name: row.name,
    description: row.description,
    context: row.context,
    queryText: row.queryText,
    filters: parseFiltersJson(row.filtersJson, row.context),
    sort: parseSort(JSON.parse(row.sortJson || "{}"), row.context),
    isActive: row.isActive,
    includeInDiscovery: row.includeInDiscovery,
    notificationMode: row.notificationMode,
    lastExecutedAt: row.lastExecutedAt,
    lastSuccessfulAt: row.lastSuccessfulAt,
    lastResultCount: row.lastResultCount,
    nextReviewAt: row.nextReviewAt,
    migrationWarning: row.migrationWarning,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function createSavedSearch(
  userId: string,
  input: {
    profileId?: string | null;
    name: string;
    description?: string;
    context: SearchContext;
    queryText?: string;
    filters?: SearchFilterDefinition;
    sort?: SearchSortDefinition;
    notificationMode?: CanonicalSavedSearchRecord["notificationMode"];
    includeInDiscovery?: boolean;
  },
) {
  if (input.profileId) await assertProfileOwned(userId, input.profileId);
  const filters = parseFilters(input.filters ?? emptyFilters(), input.context);
  const sort = parseSort(input.sort ?? DEFAULT_SORT, input.context);

  return prisma.canonicalSavedSearch.create({
    data: {
      userId,
      profileId: input.profileId ?? null,
      name: input.name,
      description: input.description ?? "",
      context: input.context,
      queryText: input.queryText ?? "",
      filtersJson: serializeFilters(filters),
      filterSchemaVersion: FILTER_SCHEMA_VERSION,
      sortJson: serializeSort(sort),
      notificationMode: input.notificationMode ?? "NONE",
      includeInDiscovery: input.includeInDiscovery ?? true,
    },
  });
}

export async function updateSavedSearch(
  userId: string,
  id: string,
  input: Partial<{
    name: string;
    description: string;
    queryText: string;
    filters: SearchFilterDefinition;
    sort: SearchSortDefinition;
    isActive: boolean;
    notificationMode: CanonicalSavedSearchRecord["notificationMode"];
  }>,
) {
  const existing = await prisma.canonicalSavedSearch.findFirstOrThrow({
    where: { id, userId },
  });
  const filters = input.filters
    ? parseFilters(input.filters, existing.context)
    : parseFiltersJson(existing.filtersJson, existing.context);
  const sort = input.sort
    ? parseSort(input.sort, existing.context)
    : parseSort(JSON.parse(existing.sortJson), existing.context);

  return prisma.canonicalSavedSearch.update({
    where: { id },
    data: {
      name: input.name,
      description: input.description,
      queryText: input.queryText,
      filtersJson: input.filters ? serializeFilters(filters) : undefined,
      sortJson: input.sort ? serializeSort(sort) : undefined,
      isActive: input.isActive,
      notificationMode: input.notificationMode,
    },
  });
}

export async function getSavedSearch(userId: string, id: string): Promise<CanonicalSavedSearchRecord> {
  await assertCanonicalSavedSearchOwned(userId, id);
  const row = await prisma.canonicalSavedSearch.findFirstOrThrow({ where: { id, userId } });
  return mapRecord(row);
}

export async function listSavedSearches(
  userId: string,
  opts?: { profileId?: string | null; context?: SearchContext; activeOnly?: boolean },
): Promise<CanonicalSavedSearchRecord[]> {
  await migrateLegacySavedSearchesForUser(userId, opts?.profileId ?? null);
  if (opts?.profileId) await assertProfileOwned(userId, opts.profileId);

  const rows = await prisma.canonicalSavedSearch.findMany({
    where: {
      userId,
      ...(opts?.profileId ? { profileId: opts.profileId } : {}),
      ...(opts?.context ? { context: opts.context } : {}),
      ...(opts?.activeOnly ? { isActive: true } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: PERF_LIMITS.savedSearches.max,
  });
  return rows.map(mapRecord);
}

export async function deleteSavedSearch(userId: string, id: string) {
  await assertCanonicalSavedSearchOwned(userId, id);
  const linked = await prisma.radarWatchlist.count({ where: { savedSearchId: id } });
  if (linked > 0) {
    await prisma.radarWatchlist.updateMany({
      where: { savedSearchId: id },
      data: { savedSearchId: null, isActive: false },
    });
  }
  const result = await prisma.canonicalSavedSearch.delete({ where: { id } });
  await auditSensitiveMutation(userId, "delete", "saved_search.delete", "CanonicalSavedSearch", id);
  return result;
}

export async function duplicateSavedSearch(userId: string, id: string) {
  const source = await getSavedSearch(userId, id);
  return createSavedSearch(userId, {
    profileId: source.profileId,
    name: `${source.name} (copy)`,
    description: source.description,
    context: source.context,
    queryText: source.queryText,
    filters: source.filters,
    sort: source.sort,
    notificationMode: source.notificationMode,
    includeInDiscovery: source.includeInDiscovery,
  });
}

export async function activateSavedSearch(userId: string, id: string) {
  return updateSavedSearch(userId, id, { isActive: true });
}

export async function deactivateSavedSearch(userId: string, id: string) {
  return updateSavedSearch(userId, id, { isActive: false });
}

export async function countSavedSearchResults(userId: string, id: string): Promise<number> {
  const search = await getSavedSearch(userId, id);
  if (search.migrationWarning) return 0;
  const where = buildOpportunityWhere(userId, search.filters, search.queryText);
  return prisma.opportunity.count({ where });
}

export async function executeSavedSearch(
  userId: string,
  id: string,
  opts?: { limit?: number; cursor?: string },
): Promise<ExecuteSavedSearchResult> {
  const search = await getSavedSearch(userId, id);
  if (!search.isActive) {
    throw new Error("Saved search is inactive");
  }
  if (search.migrationWarning) {
    throw new Error(`Saved search requires review: ${search.migrationWarning}`);
  }

  const execution = await prisma.searchExecution.create({
    data: {
      userId,
      savedSearchId: id,
      context: search.context,
      queryText: search.queryText,
      filtersSnapshot: serializeFilters(search.filters),
      sortSnapshot: serializeSort(search.sort),
      status: "RUNNING",
    },
  });

  try {
    const discoveryFilters = canonicalToDiscoveryFilters(search.queryText, search.filters);
    const ranked = await getRankedOpportunitiesForUser({
      userId,
      profileId: search.profileId,
      context: search.context === "DISCOVERY" ? "DISCOVERY" : "SEARCH",
      filters: {
        q: discoveryFilters.q,
        categories: discoveryFilters.categories,
        minValue: discoveryFilters.minValue,
        maxValue: discoveryFilters.maxValue,
        minScore: discoveryFilters.minScore,
        excludeArchived: true,
        excludeExpired: filtersExcludeExpired(search.filters),
      },
      limit: opts?.limit ?? 24,
      cursor: opts?.cursor,
    });

    const completed = await prisma.searchExecution.update({
      where: { id: execution.id },
      data: {
        status: "COMPLETED",
        resultCount: ranked.totalCandidates,
        completedAt: new Date(),
      },
    });

    await prisma.canonicalSavedSearch.update({
      where: { id },
      data: {
        lastExecutedAt: new Date(),
        lastSuccessfulAt: new Date(),
        lastResultCount: ranked.totalCandidates,
      },
    });

    const ids = ranked.items.map((i) => i.opportunityId);
    const titles = ids.length
      ? await prisma.opportunity.findMany({
          where: { id: { in: ids }, userId },
          select: { id: true, title: true },
        })
      : [];
    const titleMap = new Map(titles.map((t) => [t.id, t.title]));

    return {
      execution: mapExecution(completed),
      items: ranked.items.map((i) => ({
        id: i.opportunityId,
        title: titleMap.get(i.opportunityId) ?? "",
        rankScore: i.rankScore,
      })),
      total: ranked.totalCandidates,
      cursor: ranked.nextCursor,
    };
  } catch (err) {
    const failed = await prisma.searchExecution.update({
      where: { id: execution.id },
      data: {
        status: "FAILED",
        completedAt: new Date(),
        errorCode: "EXECUTION_FAILED",
        errorSummary: err instanceof Error ? err.message.slice(0, 200) : "Execution failed",
      },
    });
    return {
      execution: mapExecution(failed),
      items: [],
      total: 0,
    };
  }
}

export async function previewSavedSearch(
  userId: string,
  input: {
    profileId?: string | null;
    context: SearchContext;
    queryText?: string;
    filters?: SearchFilterDefinition;
    limit?: number;
  },
) {
  const filters = parseFilters(input.filters ?? emptyFilters(), input.context);
  const discoveryFilters = canonicalToDiscoveryFilters(input.queryText, filters);
  const ranked = await getRankedOpportunitiesForUser({
    userId,
    profileId: input.profileId,
    context: "SEARCH",
    filters: {
      q: discoveryFilters.q,
      categories: discoveryFilters.categories,
      minValue: discoveryFilters.minValue,
      maxValue: discoveryFilters.maxValue,
      minScore: discoveryFilters.minScore,
    },
    limit: input.limit ?? 12,
  });
  return { total: ranked.totalCandidates, items: ranked.items };
}

function filtersExcludeExpired(filters: SearchFilterDefinition): boolean {
  return !filters.deadline?.includeUnknown;
}

function mapExecution(row: {
  id: string;
  userId: string;
  savedSearchId: string | null;
  context: SearchContext;
  queryText: string;
  filtersSnapshot: string;
  sortSnapshot: string;
  status: SearchExecutionRecord["status"];
  resultCount: number | null;
  startedAt: Date;
  completedAt: Date | null;
  errorCode: string | null;
  errorSummary: string | null;
}): SearchExecutionRecord {
  return {
    id: row.id,
    userId: row.userId,
    savedSearchId: row.savedSearchId,
    context: row.context,
    queryText: row.queryText,
    filtersSnapshot: parseFiltersJson(row.filtersSnapshot, row.context),
    sortSnapshot: parseSort(JSON.parse(row.sortSnapshot || "{}"), row.context),
    status: row.status,
    resultCount: row.resultCount,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    errorCode: row.errorCode,
    errorSummary: row.errorSummary,
  };
}

export { dedupeKey, SAVED_SEARCH_VERSION };
