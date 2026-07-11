# Baseline Benchmark — Campaign 2

**Captured:** Run `npm run benchmark:baseline` before and after optimizations.

## Tooling Targets (dev environment)

| Metric | Baseline (pre-C2) | Post-C2 |
|--------|-------------------|---------|
| typecheck | ~12s | ~12s |
| unit tests | ~6s | ~6s |
| production build | ~22s | ~22s |

## Query Targets (seed user, dev DB)

| Route / Query | Target | Post-C2 |
|---------------|--------|---------|
| Command Center stats | <200ms | Aggregate queries (no full table load) |
| Opportunity search (24) | <500ms | Paginated + indexed |
| Timeline list (50) | <300ms | Cursor + projection select |
| Notifications (50) | <300ms | Cursor pagination |

## Methodology

1. `npm run benchmark:baseline` outputs JSON timings
2. Compare against post-optimization run on same hardware
3. Stress scale tests use `npm run benchmark` (--scale=small for CI)

## Notes

- SQLite dev DB — production PostgreSQL may differ
- Full 100k/1M stress requires `--scale=full` locally
