# Filter Schema — search-filters-v1

**Version constant:** `FILTER_SCHEMA_VERSION = "search-filters-v1"`

## Structure

Validated with Zod strict schema in `src/lib/search/schema.ts`.

```ts
type SearchFilterDefinition = {
  version: "search-filters-v1";
  categories?: string[];
  opportunityTypes?: string[];
  locations?: { country?, state?, county?, city?, postalCode?, radiusMiles? };
  minimumValueMinor?: number;  // integer cents
  maximumValueMinor?: number;
  currency?: string;
  minimumLootScore?: number;
  minimumProfileMatch?: number;
  minimumVerificationConfidence?: number;
  priorities?: string[];
  statuses?: string[];
  sourceTrustLevels?: string[];
  deadline?: { from?, to?, includeUnknown? };
  maximumEffortMinutes?: number;
  maximumRiskLevel?: string;
  verifiedOnly?: boolean;
  activeOnly?: boolean;
  noContractOnly?: boolean;
  localOnly?: boolean;
  tags?: string[];
  excludedCategories?: string[];
  excludedSources?: string[];
};
```

## Rules

- Unknown fields rejected (`.strict()`)
- No raw SQL, Prisma objects, or executable expressions
- Context capability registry validates supported keys per `SearchContext`
- Unsupported filters throw validation error (not silently ignored)
- Deterministic serialization via `serializeFilters()` for dedupe and snapshots

## Storage

`CanonicalSavedSearch.filtersJson` + `filterSchemaVersion` column.

Execution snapshots store serialized filters at run time in `SearchExecution.filtersSnapshot`.

## Migration

Legacy discovery JSON mapped via `discoveryToCanonicalFilters()`. Unmappable fields set `migrationWarning` and block execution until reviewed.
