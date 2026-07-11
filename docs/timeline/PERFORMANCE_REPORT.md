# Timeline Performance Report

## Index Strategy

All list queries use `buildActivityWhere()` with mandatory `userId` filter — no full table scans.

| Index | Query Pattern |
|-------|---------------|
| `[userId, createdAt]` | Default feed, cursor pagination |
| `[userId, category, createdAt]` | Category filters |
| `[userId, status, createdAt]` | Pinned/archived filters |
| `[correlationId, createdAt]` | Workflow chains |
| `[threadId, createdAt]` | Activity threads |
| `[sourceType, sourceId]` | Entity-scoped history |
| `[eventType, createdAt]` | Type-specific queries |

## Pagination

Cursor-based pagination via `listTimelineEvents()`:

- Order: `createdAt DESC`, `id DESC`
- Cursor: event `id`
- Default page size: 50

## Benchmark (Scaled)

Unit test `handles high-volume publish benchmark (scaled)`:

- Publishes 200 events sequentially through bus
- Target: completes under 60 seconds
- Full million-event benchmark deferred to Phase 2H load testing

## Projections

| Scale | Approach |
|-------|----------|
| 100k events/user | Indexes sufficient for SQLite dev |
| 1M+ events | Partition by `userId` + date (future) |
| Production | PostgreSQL with BRIN/partition on `createdAt` |

## Query Rules

1. Always filter by `userId` first
2. Never `findMany` without `take`
3. Use correlation/thread indexes for grouped views
4. Full-text search uses `contains` on title/summary/tags (SQLite); upgrade to FTS in production
