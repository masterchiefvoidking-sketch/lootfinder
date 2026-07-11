# Phase 2G Pre-Implementation Inventory

**Date:** 2026-07-11  
**Gate:** PHASE 2G READY (from `docs/connectors/PHASE_2F_REPORT.md`)

## Fragmented Timeline State (Before)

| Location | Issue |
|----------|-------|
| `prisma/schema.prisma` — `TimelineEvent` | Simple model: `opportunityId`, `type`, `description`, `metadata` only |
| `src/lib/services/timeline.ts` | Direct `prisma.timelineEvent.create` via `recordTimelineEvent()` |
| `InteractionEvent` | Separate user-behavior model |
| `ConnectorActivity`, `RadarEvent` | Domain-specific activity tables |
| `src/lib/ecc/types.ts`, `funding/types.ts` | Duplicate `TimelineEvent` interface shapes |
| `getRecentTimeline()` | No `userId` filter (security gap) |

## Direct `recordTimelineEvent` Consumers

- `opportunity.ts`
- `analyst.ts`
- `reminders.ts`
- `automation.ts`
- `attachments.ts`
- `checklist.ts`
- `notes.ts`
- `batch.ts` (indirect via pipeline)

## Decision

- Introduce canonical `ActivityEvent` model (rich fields, indexes, visibility)
- Single write path: `publishTimelineEvent()` in `src/lib/timeline/bus.ts`
- Legacy `TimelineEvent` retained; new events flow through bus only
- `recordTimelineEvent()` becomes a compatibility adapter mapping legacy types → catalog

## Out of Scope (Phase 2H)

- Workflow engine orchestration
- Cross-module declarative state machines
- Release candidate audit
