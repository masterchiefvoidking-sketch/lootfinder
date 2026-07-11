# Query Audit — Campaign 2

## Critical Fixes (Measured)

| Query | Before | After | Evidence |
|-------|--------|-------|----------|
| `getCommandCenterStats` | Loaded ALL opportunities + scores into memory | 9 parallel `count`/`aggregate`/`groupBy` | Eliminates O(n) memory for dashboard |
| `generateReports` | Unbounded `opportunity.findMany`, unscoped `timelineEvent.findMany` | Aggregates + scoped `activityEvent.count` + bounded source sample | Reports no longer O(all opps) |
| `getPipelineBoard` | Unbounded findMany | `take: 500` (PERF_LIMITS.pipeline.max) | Caps kanban DOM/query cost |
| `discoverySearch` results | N sequential `searchResult.create` | `createMany` batch | N inserts → 1 batch |
| `listTimelineEvents` | Full row fetch | `select` projection + clampLimit | Smaller payloads |
| `renderTimelineEvent` | 2 DB round-trips | 1 query with metadata | Removes duplicate fetch |

## Remaining Unbounded (Documented)

| Module | Reason | Campaign 3 |
|--------|--------|------------|
| `radar.ts` | Complex multi-query dashboard | Stage-based limits |
| `wealth.ts` | Profile-scoped financial records | Aggregate summaries |

## Profiling Command

```bash
npm run profile:queries
```

Outputs slowest live queries + static unbounded scan.
