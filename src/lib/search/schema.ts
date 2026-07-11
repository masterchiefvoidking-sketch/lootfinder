import { z } from "zod";
import { FILTER_SCHEMA_VERSION } from "./version";
import type { SearchContext, SearchFilterDefinition, SearchSortDefinition } from "./types";
import { assertFilterSupported, assertSortSupported } from "./capabilities";

const filterSchema = z
  .object({
    version: z.literal(FILTER_SCHEMA_VERSION),
    categories: z.array(z.string()).optional(),
    opportunityTypes: z.array(z.string()).optional(),
    locations: z
      .object({
        country: z.string().optional(),
        state: z.string().optional(),
        county: z.string().optional(),
        city: z.string().optional(),
        postalCode: z.string().optional(),
        radiusMiles: z.number().optional(),
      })
      .optional(),
    minimumValueMinor: z.number().int().nonnegative().optional(),
    maximumValueMinor: z.number().int().nonnegative().optional(),
    currency: z.string().optional(),
    minimumLootScore: z.number().min(0).max(100).optional(),
    minimumProfileMatch: z.number().min(0).max(100).optional(),
    minimumVerificationConfidence: z.number().min(0).max(100).optional(),
    priorities: z.array(z.string()).optional(),
    statuses: z.array(z.string()).optional(),
    sourceTrustLevels: z.array(z.string()).optional(),
    deadline: z
      .object({
        from: z.string().optional(),
        to: z.string().optional(),
        includeUnknown: z.boolean().optional(),
      })
      .optional(),
    maximumEffortMinutes: z.number().optional(),
    maximumRiskLevel: z.string().optional(),
    verifiedOnly: z.boolean().optional(),
    activeOnly: z.boolean().optional(),
    noContractOnly: z.boolean().optional(),
    localOnly: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
    excludedCategories: z.array(z.string()).optional(),
    excludedSources: z.array(z.string()).optional(),
  })
  .strict();

const sortSchema = z.object({
  field: z.enum([
    "USER_RANK",
    "NEWEST",
    "DEADLINE",
    "VALUE_HIGH_TO_LOW",
    "VALUE_LOW_TO_HIGH",
    "LOOT_SCORE",
    "PROFILE_MATCH",
    "VERIFICATION_CONFIDENCE",
    "DISTANCE",
    "PRICE",
  ]),
  direction: z.enum(["asc", "desc"]),
});

export function parseFilters(raw: unknown, context: SearchContext): SearchFilterDefinition {
  const parsed = filterSchema.parse(raw ?? { version: FILTER_SCHEMA_VERSION });
  for (const key of Object.keys(parsed)) {
    if (key === "version" || key === "locations" || key === "deadline") continue;
    const val = parsed[key as keyof typeof parsed];
    if (val !== undefined && val !== null && !(Array.isArray(val) && val.length === 0)) {
      assertFilterSupported(context, key);
    }
  }
  return parsed;
}

export function parseSort(raw: unknown, context: SearchContext): SearchSortDefinition {
  const parsed = sortSchema.parse(raw ?? { field: "USER_RANK", direction: "desc" });
  assertSortSupported(context, parsed.field);
  return parsed;
}

export function parseFiltersJson(json: string, context: SearchContext): SearchFilterDefinition {
  try {
    return parseFilters(JSON.parse(json || "{}"), context);
  } catch {
    return { version: FILTER_SCHEMA_VERSION };
  }
}
