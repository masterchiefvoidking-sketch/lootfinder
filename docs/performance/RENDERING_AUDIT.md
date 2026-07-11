# Rendering Audit — Campaign 2

## Changes

| Component | Optimization |
|-----------|--------------|
| `VirtualList` | Windowed rendering for large feeds |
| `TimelineFeed` | Timeline uses virtualization |
| Dashboard stats | Server-side aggregates (less client data) |

## Verification

```bash
npm run profile:render
```

## Guidelines

- Feeds > 50 items → VirtualList or pagination
- Avoid mapping unbounded arrays in page components
