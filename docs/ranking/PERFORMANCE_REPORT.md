# Ranking Performance Report

**Date:** July 11, 2026  
**Version:** `ranking-v1`

## Test Method

Vitest performance test in `src/lib/ranking/ranking.test.ts`:

- **Dataset:** 10,000 synthetic `RankableOpportunityInput` records
- **Context:** DISCOVERY
- **Assertion:** Completes in < 5 seconds (in-memory rank only)

## Candidate Query Strategy

| Step | Implementation |
|------|----------------|
| Tenant scope | `where: { userId }` |
| Filters | Category, score, value, status, expiration at DB level |
| Pagination | `take` limit (default 250, max 500) |
| Ordering | `updatedAt desc, id desc` |
| Rank | Application `rankForUser` on bounded set |
| Page output | Slice ranked results |

## Indexes Added

```sql
CREATE INDEX "Opportunity_userId_deadline_idx" ON "Opportunity"("userId", "deadline");
CREATE INDEX "Opportunity_userId_updatedAt_idx" ON "Opportunity"("userId", "updatedAt");
```

Existing: `userId`, `userId+createdAt`, `userId+category`.

## Removed Anti-Patterns

| Pattern | Replacement |
|---------|-------------|
| `fetchAllOpportunities()` | `getOpportunityCandidates` |
| ECC `priorityScore.create` per compute | On-demand rank only |
| Full-table discovery load | Bounded 250 candidates |

## Limitations

- Weighted ranking is **not** fully in SQL — candidates are narrowed in DB, scored in app
- 10k test validates engine throughput, not 100k DB scale
- Explain output computed per item (no snapshot cache in v1)

## Targets

| Metric | Target | Status |
|--------|--------|--------|
| No full-table user-facing loads | Required | Converted paths bounded |
| 10k in-memory rank | < 5s | Test enforced |
| Stable pagination | Deterministic tie-break | `compareRanked` by id |
