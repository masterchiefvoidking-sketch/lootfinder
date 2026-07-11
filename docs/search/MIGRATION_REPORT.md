# Saved Search Migration Report

**Phase:** 2E  
**Migration function:** `migrateLegacySavedSearchesForUser()` in `src/lib/search/migrate.ts`

## Sources Migrated

| Legacy Model | Target Context | Identity Key |
|--------------|----------------|--------------|
| `OpportunitySavedSearch` | OPPORTUNITY | `legacyOppSearchId` |
| `SavedOpportunityFilter` | DISCOVERY | `legacyFilterId` |

## Process

1. List legacy records for user (optionally profile-scoped)
2. Skip if `legacyOppSearchId` / `legacyFilterId` already mapped
3. Parse legacy JSON via `discoveryToCanonicalFilters()`
4. Detect duplicates via normalized `dedupeKey`
5. Preserve timestamps, active state, notification mode where mappable
6. Set `migrationWarning` on parse failures (blocks execution)

## Unmappable Fields

Legacy fields without v1 equivalents (e.g. `tags`, `refreshSchedule` on OpportunitySavedSearch) are not silently discarded — notification mode maps from refresh schedule; unmappable filter keys produce warnings.

## Execution History

Legacy `SearchQuery` / `SearchRun` records are not migrated to `SearchExecution` in v1 — new executions write to canonical model only.

## Writable Path Policy

After migration, new definitions must use `createSavedSearch()`. Legacy models are read-only except explicit legacy delete helper.

## Duplicate Detection

Normalized: userId + profileId + context + queryText (trimmed, lowercased) + serialized filters + serialized sort.

## Records

Migration runs lazily on `listSavedSearches()` — counts depend on existing legacy data per deployment.
