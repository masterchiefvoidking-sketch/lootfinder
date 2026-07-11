import { prisma } from "@/lib/prisma";
import { discoveryToCanonicalFilters } from "./filters/opportunity";
import { serializeFilters, dedupeKey } from "./serialize";
import { DEFAULT_SORT } from "./types";
import { serializeSort } from "./serialize";
import type { DiscoverySearchFilters } from "@/lib/discovery/types";

export async function migrateLegacySavedSearchesForUser(
  userId: string,
  profileId?: string | null,
): Promise<number> {
  let migrated = 0;

  const oppSearches = await prisma.opportunitySavedSearch.findMany({
    where: profileId
      ? { profileId, profile: { userId } }
      : { profile: { userId } },
  });

  for (const legacy of oppSearches) {
    const existing = await prisma.canonicalSavedSearch.findFirst({
      where: { legacyOppSearchId: legacy.id },
    });
    if (existing) continue;

    let filters;
    let warning = "";
    try {
      const parsed = JSON.parse(legacy.filters || "{}") as DiscoverySearchFilters;
      filters = discoveryToCanonicalFilters(parsed);
    } catch {
      filters = { version: "search-filters-v1" as const };
      warning = "Legacy filters could not be fully mapped";
    }

    const key = dedupeKey({
      userId,
      profileId: legacy.profileId,
      context: "OPPORTUNITY",
      queryText: legacy.query,
      filters,
      sort: DEFAULT_SORT,
    });

    const duplicate = await prisma.canonicalSavedSearch.findFirst({
      where: { userId, filtersJson: serializeFilters(filters), queryText: legacy.query },
    });
    if (duplicate) {
      await prisma.canonicalSavedSearch.update({
        where: { id: duplicate.id },
        data: { legacyOppSearchId: legacy.id },
      });
      continue;
    }

    await prisma.canonicalSavedSearch.create({
      data: {
        userId,
        profileId: legacy.profileId,
        name: legacy.name,
        description: legacy.notes,
        context: "OPPORTUNITY",
        queryText: legacy.query,
        filtersJson: serializeFilters(filters),
        sortJson: serializeSort(DEFAULT_SORT),
        isActive: legacy.isActive,
        notificationMode: legacy.notificationRules.includes("notify") ? "IN_APP" : "NONE",
        lastExecutedAt: legacy.lastRunAt,
        lastSuccessfulAt: legacy.lastRunAt,
        legacyOppSearchId: legacy.id,
        migrationWarning: warning,
      },
    });
    migrated++;
  }

  const filterRows = await prisma.savedOpportunityFilter.findMany({ where: { userId } });
  for (const legacy of filterRows) {
    const existing = await prisma.canonicalSavedSearch.findFirst({
      where: { legacyFilterId: legacy.id },
    });
    if (existing) continue;

    let filters;
    let warning = "";
    try {
      filters = discoveryToCanonicalFilters(JSON.parse(legacy.filters || "{}"));
    } catch {
      filters = { version: "search-filters-v1" as const };
      warning = "Legacy SavedOpportunityFilter could not be mapped";
    }

    await prisma.canonicalSavedSearch.create({
      data: {
        userId,
        profileId: null,
        name: legacy.name,
        context: "DISCOVERY",
        queryText: "",
        filtersJson: serializeFilters(filters),
        sortJson: serializeSort(DEFAULT_SORT),
        legacyFilterId: legacy.id,
        migrationWarning: warning,
      },
    });
    migrated++;
  }

  return migrated;
}
