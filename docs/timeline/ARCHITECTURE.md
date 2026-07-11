# Timeline Architecture

**Version:** `timeline-v1` / `activity-event-v1`

## Overview

LootFinder's canonical activity platform consolidates fragmented history logging into a single **Event Bus**. Every module becomes an **Event Producer** — no direct database writes to `ActivityEvent`.

Think: GitHub Activity + Procore History + Windows Event Viewer + Salesforce Activity Timeline.

## Core Components

```
┌─────────────────┐     publishTimelineEvent()     ┌──────────────────┐
│ Discovery       │ ─────────────────────────────► │                  │
│ Search          │                                │  Event Bus       │
│ Funding         │ ─────────────────────────────► │  (bus.ts)        │
│ Connectors      │                                │                  │
│ Verification    │ ─────────────────────────────► └────────┬─────────┘
│ Automation      │                                         │
│ Security        │                                         ▼
└─────────────────┘                              ┌──────────────────┐
                                                 │  ActivityEvent   │
                                                 │  (Prisma)        │
                                                 └────────┬─────────┘
                                                          │
                    ┌─────────────────────────────────────┼─────────────────────────┐
                    ▼                                     ▼                         ▼
             list/search                           render hints              correlation chains
             pin/archive/favorite                  per event type            activity threads
```

## Canonical Model: `ActivityEvent`

Rich fields include:

- **Identity:** `userId`, `profileId`, `publisher`, `schemaVersion`
- **Classification:** `category`, `eventType`, `severity`, `priority`, `visibility`, `status`
- **Content:** `title`, `subtitle`, `summary`, `descriptionMd`, `tagsJson`
- **Linking:** `sourceType`/`sourceId`, `relatedObjectsJson`, `threadId`, `correlationId`
- **Context:** `requestId`, `sessionId`, `deepLink`, `undoToken`, `aiContextJson`
- **Attachments & metadata:** `attachmentsJson`, `metadataJson`

## Event Bus API

| Function | Purpose |
|----------|---------|
| `publishTimelineEvent()` | Single canonical write |
| `publishTimelineEventBatch()` | Batch publish (sequential) |
| `listTimelineEvents()` | User-scoped list with cursor pagination |
| `searchTimelineEvents()` | Filtered search |
| `archive()` / `pin()` / `favorite()` / `restore()` | User actions |
| `getCorrelationChain()` | Workflow chain by correlation ID |
| `getActivityThread()` | Thread grouping (e.g. project lifecycle) |

## Security

- All reads scoped by `userId`
- `visibility` filter excludes `HIDDEN`, `INTERNAL`, `SYSTEM` from user lists (except owner-internal rules)
- `assertActivityEventOwned()` on mutations
- Audit on delete via `auditSensitiveMutation`

## Correlation IDs

Workflow chains share a `correlationId`:

```
Grant discovered → Verified → Added to project → Application started → Submitted → Awarded → Funds received
```

All events in the chain share one correlation ID and appear together via `getCorrelationChain()`.

## Legacy Compatibility

`recordTimelineEvent(opportunityId, type, description)` maps uppercase legacy types through `LEGACY_TIMELINE_TYPE_MAP` to catalog `eventType` values and publishes through the bus.

## Indexes

- `[userId, createdAt]` — primary feed
- `[userId, category, createdAt]` — category filters
- `[correlationId, createdAt]` — workflow chains
- `[threadId, createdAt]` — activity threads
- `[eventType, createdAt]` — type queries
- `[sourceType, sourceId]` — entity-scoped history

## Module Layout

```
src/lib/timeline/
├── bus.ts          # Single write path
├── catalog.ts      # Event type registry
├── service.ts      # Read/mutate API
├── publishers.ts   # Domain publisher helpers
├── render.ts       # Rich per-type rendering
├── filters.ts      # Query builder
├── correlate.ts    # Correlation/thread helpers
├── schema.ts       # Zod validation
└── types.ts        # Shared types
```
