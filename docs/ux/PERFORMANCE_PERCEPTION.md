# Performance Perception — Campaign 1

## Techniques Applied

| Technique | Where |
|-----------|-------|
| Skeleton loaders | `ListSkeleton`, `PageSkeleton`, discover search fallback |
| Suspense boundaries | Filtered pages, discover search bar |
| `animate-pulse` skeletons | Replaces spinners where possible |
| Reduced motion | Respects `prefers-reduced-motion` |
| No layout shift | Fixed header height (h-14), consistent page padding |
| Optimistic batch UI | Opportunity list bulk actions |

## Measured Areas (Dev Build)

| Screen | Perception |
|--------|------------|
| Dashboard | Fast — server-rendered widgets |
| Discover | Good — skeleton on search bar |
| Timeline | Fast — list render |
| Connectors | Fast — health fetched in parallel |
| Command palette | Instant — client-side filter |

## Honest Limits

- No RUM instrumentation in Campaign 1
- Full Lighthouse audit scheduled for Campaign 2
- Million-event timeline benchmark remains in Phase 2H scope

## Goal

Users should feel the app responds immediately to navigation and actions, even when data is loading.
