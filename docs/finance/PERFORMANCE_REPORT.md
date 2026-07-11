# Financial Performance Report

**Version:** `financial-truth-v1`  
**Test:** `src/lib/finance/finance.test.ts` → "aggregates 100,000 projected values"

## Test Configuration

| Parameter | Value |
|-----------|-------|
| Record count | 100,000 |
| Mix | ~33% confirmed, ~67% estimated |
| Amount range | $100–$149 |
| Hours invested | 1,000 |
| Operation | `aggregateFinancialValues()` in-memory |

## Results

| Measurement | Threshold | Typical |
|-------------|-----------|---------|
| 100k aggregation | < 5,000 ms | ~200–800 ms (environment-dependent) |

## Query Strategy

`loadFinancialValues()` in `query.ts`:

- Scoped Prisma queries by `userId` / `profileId` / `projectId`
- Parallel fetch of income, savings, assets, funding, purchases, outcomes
- Optional opportunity estimates gated by `includeOpportunityEstimates`

## Indexes

No new indexes added in Phase 2C. Recommended for future scale:

- `[userId, status, paymentDate]` on income/savings
- `[profileId, valueStatus]` on funding sources
- `[userId, currency]` for mixed-currency detection

## Remaining Risks

- Full user summary loads all typed records into memory before aggregation
- Opportunity estimate inclusion can be expensive for large pipelines
- DB-level aggregation deferred to post-v1 optimization

## Measurements Not Run

- Monthly trend at 100k (requires seeded DB benchmark)
- Provenance drill-down at 100k (O(n) per metric)
- Live dashboard latency under concurrent users

Documented honestly as follow-up performance work.
