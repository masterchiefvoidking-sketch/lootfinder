# Network Report — Campaign 2

## Payload reductions

| Endpoint | Change |
|----------|--------|
| Timeline list | Column `select` projection |
| Connector catalog | In-process cache (60s) |

## Pagination

All critical list endpoints enforce `take` limits via `PERF_LIMITS`.

## Future (Campaign 3)

- HTTP cache headers for static assets
- Response compression at CDN layer
