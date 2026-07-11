# Memory Report — Campaign 2

## Before

`getCommandCenterStats` loaded all opportunities + all scores into Node heap.

`generateReports` loaded all opportunities, all timeline events (unscoped), all sources with nested opportunities.

## After

| Function | Memory pattern |
|----------|----------------|
| `getCommandCenterStats` | O(1) aggregate results |
| `generateReports` | O(sources) bounded sample (50 sources × 500 opps max) |
| `getPipelineBoard` | O(500) max |

## Stress benchmark

`npm run benchmark` reports heap delta for seed + query phase.
