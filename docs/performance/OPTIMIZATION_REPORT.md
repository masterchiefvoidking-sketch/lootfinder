# Optimization Report — Campaign 2

## Evidence-backed optimizations

| ID | Optimization | Before | After | Measured |
|----|--------------|--------|-------|----------|
| O1 | Dashboard stats aggregates | O(n) load all opps | 9 parallel aggregates | benchmark: 9ms @ 500 opps |
| O2 | Timeline projection + limit | Full row | select + clamp 50 | benchmark: 5ms first page |
| O3 | Reports aggregates | Unbounded findMany | groupBy/count | unit tests pass |
| O4 | Pipeline cap | Unbounded | take 500 | verify passes |
| O5 | Discovery createMany | N inserts | 1 batch | code path |
| O6 | Virtual timeline | All DOM nodes | VirtualList window | profile:render |
| O7 | Connector catalog cache | Repeated parse | 60s TTL | connectors page |
| O8 | Saved search limit | Unbounded | take 500 | verify passes |
| O9 | Connector list limit | Unbounded | take 100 | verify passes |

## Not optimized (documented debt)

- Radar dashboard queries
- Wealth financial record loads
- Automation batch internals
