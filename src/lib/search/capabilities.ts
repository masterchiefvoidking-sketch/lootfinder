import type { SearchContext } from "./types";

export const SEARCH_CAPABILITIES: Record<
  SearchContext,
  { filters: string[]; sorts: string[] }
> = {
  OPPORTUNITY: {
    filters: [
      "categories",
      "locations",
      "minimumValueMinor",
      "maximumValueMinor",
      "minimumLootScore",
      "minimumVerificationConfidence",
      "deadline",
      "verifiedOnly",
      "activeOnly",
      "noContractOnly",
      "localOnly",
      "statuses",
      "excludedCategories",
    ],
    sorts: ["USER_RANK", "NEWEST", "DEADLINE", "VALUE_HIGH_TO_LOW", "LOOT_SCORE", "PROFILE_MATCH", "VERIFICATION_CONFIDENCE"],
  },
  DISCOVERY: {
    filters: [
      "categories",
      "locations",
      "minimumValueMinor",
      "maximumValueMinor",
      "minimumLootScore",
      "deadline",
      "verifiedOnly",
      "localOnly",
      "excludedCategories",
    ],
    sorts: ["USER_RANK", "NEWEST", "DEADLINE", "VALUE_HIGH_TO_LOW", "LOOT_SCORE"],
  },
  MARKETPLACE: {
    filters: ["categories", "locations", "minimumValueMinor", "maximumValueMinor", "tags"],
    sorts: ["PRICE", "VALUE_HIGH_TO_LOW", "NEWEST"],
  },
  SOURCE: {
    filters: ["tags", "sourceTrustLevels"],
    sorts: ["NEWEST"],
  },
  PROJECT: {
    filters: ["categories", "minimumValueMinor", "statuses"],
    sorts: ["USER_RANK", "DEADLINE"],
  },
  FUNDING: {
    filters: ["categories", "minimumValueMinor", "statuses"],
    sorts: ["VALUE_HIGH_TO_LOW", "DEADLINE"],
  },
  RADAR: {
    filters: ["categories", "minimumLootScore", "deadline", "verifiedOnly"],
    sorts: ["USER_RANK", "NEWEST"],
  },
};

export function assertFilterSupported(context: SearchContext, filterKey: string): void {
  const allowed = SEARCH_CAPABILITIES[context]?.filters ?? [];
  if (!allowed.includes(filterKey)) {
    throw new Error(`Filter "${filterKey}" is not supported for context ${context}`);
  }
}

export function assertSortSupported(context: SearchContext, sortField: string): void {
  const allowed = SEARCH_CAPABILITIES[context]?.sorts ?? [];
  if (!allowed.includes(sortField)) {
    throw new Error(`Sort "${sortField}" is not supported for context ${context}`);
  }
}
