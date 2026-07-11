# Saved Search Performance Report

**Date:** July 11, 2026  
**Version:** `saved-search-v1`

## Test Method

Vitest tests in `src/lib/search/search.test.ts`:

| Test | Dataset | Target |
|------|---------|--------|
| Filter serialization | 1,000 filter sets | < 2s |
| Ranking integration | Via `executeSavedSearch` | Uses bounded `getRankedOpportunitiesForUser` |

## Query Strategy

| Step | Implementation |
|------|----------------|
| Ownership | `where: { userId }` first |
| Filters | `buildOpportunityWhere()` explicit Prisma conditions |
| Ranking | Bounded candidate set (Phase 2B, max 500) |
| Pagination | Cursor via ranking engine |
| Count | `prisma.opportunity.count({ where })` — no full result load |

## Indexes Added

```prisma
@@index([userId, context, updatedAt])  // CanonicalSavedSearch
@@index([userId, isActive])
@@index([profileId, context])
@@index([userId, startedAt])            // SearchExecution
@@index([savedSearchId, startedAt])
@@index([savedSearchId])                // RadarWatchlist
```

## Large-Scale Note

Full 100k opportunity / 1k saved search / 10k execution load test is documented as a manual/CI-extended target. In-memory serialization and bounded ranking paths are enforced in unit tests. DB-scale performance depends on existing `Opportunity` userId indexes from Phase 2B.

## Anti-Patterns Removed

| Pattern | Replacement |
|---------|-------------|
| `opportunitySavedSearch.createMany` in seed | `createSavedSearch` |
| Unscoped radar scan queries | `userId` + canonical where |
| Full-table result load for count | `count()` query |
