import type { Prisma } from "@/generated/prisma/client";
import type { SearchFilterDefinition } from "../types";
import type { DiscoverySearchFilters } from "@/lib/discovery/types";

/** Convert canonical filters to discovery/ranking filter input */
export function canonicalToDiscoveryFilters(
  queryText: string | null | undefined,
  filters: SearchFilterDefinition,
): DiscoverySearchFilters {
  const out: DiscoverySearchFilters = {
    q: queryText || undefined,
    page: 1,
    pageSize: 24,
    sortBy: "relevance",
    sortDir: "desc",
  };

  if (filters.categories?.length) {
    out.categories = filters.categories as DiscoverySearchFilters["categories"];
  }
  if (filters.locations?.country) out.country = filters.locations.country;
  if (filters.locations?.state) out.state = filters.locations.state;
  if (filters.locations?.county) out.county = filters.locations.county;
  if (filters.locations?.city) out.city = filters.locations.city;
  if (filters.locations?.radiusMiles) out.maxDistanceMiles = filters.locations.radiusMiles;
  if (filters.minimumValueMinor != null) out.minValue = filters.minimumValueMinor / 100;
  if (filters.maximumValueMinor != null) out.maxValue = filters.maximumValueMinor / 100;
  if (filters.minimumLootScore != null) out.minScore = filters.minimumLootScore;
  if (filters.verifiedOnly) out.verifiedSourceOnly = true;
  if (filters.noContractOnly) out.noContract = true;
  if (filters.localOnly) out.localOnly = true;
  if (filters.deadline?.from) out.deadlineAfter = filters.deadline.from;
  if (filters.deadline?.to) out.deadlineBefore = filters.deadline.to;
  if (filters.excludedCategories?.length) {
    // handled at ranking layer via intelligence settings approximation
  }

  return out;
}

/** Convert legacy discovery filters to canonical v1 */
export function discoveryToCanonicalFilters(
  filters: DiscoverySearchFilters,
): SearchFilterDefinition {
  const canonical: SearchFilterDefinition = { version: "search-filters-v1" };
  if (filters.categories?.length) canonical.categories = [...filters.categories];
  if (filters.country || filters.state || filters.city) {
    canonical.locations = {
      country: filters.country,
      state: filters.state,
      county: filters.county,
      city: filters.city,
      radiusMiles: filters.maxDistanceMiles,
    };
  }
  if (filters.minValue != null) canonical.minimumValueMinor = Math.round(filters.minValue * 100);
  if (filters.maxValue != null) canonical.maximumValueMinor = Math.round(filters.maxValue * 100);
  if (filters.minScore != null) canonical.minimumLootScore = filters.minScore;
  if (filters.verifiedSourceOnly) canonical.verifiedOnly = true;
  if (filters.noContract) canonical.noContractOnly = true;
  if (filters.localOnly) canonical.localOnly = true;
  if (filters.deadlineAfter || filters.deadlineBefore) {
    canonical.deadline = {
      from: filters.deadlineAfter,
      to: filters.deadlineBefore,
    };
  }
  return canonical;
}

export function buildOpportunityWhere(
  userId: string,
  filters: SearchFilterDefinition,
  queryText?: string | null,
): Prisma.OpportunityWhereInput {
  const and: Prisma.OpportunityWhereInput[] = [{ userId }];

  if (filters.categories?.length) {
    and.push({ category: { in: filters.categories as never[] } });
  }
  if (filters.minimumValueMinor != null) {
    and.push({ estimatedValue: { gte: filters.minimumValueMinor / 100 } });
  }
  if (filters.maximumValueMinor != null) {
    and.push({ estimatedValue: { lte: filters.maximumValueMinor / 100 } });
  }
  if (filters.minimumLootScore != null) {
    and.push({ score: { totalScore: { gte: filters.minimumLootScore } } });
  }
  if (filters.verifiedOnly) {
    and.push({ isOfficialSource: true });
  }
  if (filters.noContractOnly) {
    and.push({ contractBurden: { lte: 2 } });
  }
  if (filters.deadline?.to) {
    and.push({ deadline: { lte: new Date(filters.deadline.to) } });
  }
  if (filters.deadline?.from) {
    and.push({ deadline: { gte: new Date(filters.deadline.from) } });
  }
  if (queryText?.trim()) {
    const q = queryText.trim();
    and.push({
      OR: [
        { title: { contains: q } },
        { summary: { contains: q } },
        { eligibility: { contains: q } },
      ],
    });
  }

  return { AND: and };
}
