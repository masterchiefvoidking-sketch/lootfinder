# Phase 2G Report — Canonical Timeline & Activity Platform

**Branch:** `cursor/phase-2g-canonical-timeline-2f90`  
**Version:** `timeline-v1` / `activity-event-v1`

---

## 1. Readiness Gate

**PHASE 2G READY** — confirmed in `docs/connectors/PHASE_2F_REPORT.md`

## 2. Executive Summary

Phase 2G establishes LootFinder's unified event backbone. All activity flows through `publishTimelineEvent()` — a single canonical write path replacing fragmented per-module history logging.

## 3. Problem Statement

Before Phase 2G, timeline data was scattered across `TimelineEvent`, `InteractionEvent`, `ConnectorActivity`, and domain-specific tables with inconsistent shapes and no correlation support.

## 4. Solution Overview

Introduced `ActivityEvent` model, event catalog, event bus, rich rendering, correlation IDs, activity threads, and user-scoped query API.

## 5. Canonical Model

`ActivityEvent` with 30+ fields including category, severity, priority, visibility, rich content, source linking, correlation, and metadata.

## 6. Schema Enums

- `ActivityEventCategory` (17 values)
- `ActivityEventSeverity` (5 values)
- `ActivityEventPriority` (4 values)
- `ActivityEventVisibility` (5 values)
- `ActivityEventStatus` (3 values)

## 7. Event Bus

`src/lib/timeline/bus.ts` — sole `prisma.activityEvent.create` path.

## 8. Event Catalog

55+ registered event types in `src/lib/timeline/catalog.ts` with validation at publish time.

## 9. Publisher Modules

Domain helpers in `src/lib/timeline/publishers.ts` for Discovery, Search, Funding, Connectors, Verification, Notifications, Radar, Automation, Security.

## 10. Legacy Adapter

`recordTimelineEvent()` in `src/lib/services/timeline.ts` maps uppercase legacy types via `LEGACY_TIMELINE_TYPE_MAP`.

## 11. Correlation IDs

`newCorrelationId()`, `continueCorrelation()`, `correlationKey()` — workflow chains share IDs.

## 12. Activity Threads

`threadIdFor()` groups related events (e.g. `thread_opportunity_{id}`).

## 13. Rich Rendering

`renderActivityEvent()` with hint-based metrics for funding, connector, verification, AI events.

## 14. Timeline Filters

Category, severity, status, source, correlation, thread, text search, favorites, pinned, date range.

## 15. Timeline API — Publish

`publishTimelineEvent()`, `publishTimelineEventBatch()`

## 16. Timeline API — Read

`listTimelineEvents()`, `searchTimelineEvents()`, `paginateTimeline()`, `getTimelineEvent()`

## 17. Timeline API — Mutate

`archiveTimelineEvent()`, `pinTimelineEvent()`, `favoriteTimelineEvent()`, `restoreTimelineEvent()`, `deleteTimelineEvent()`

## 18. Timeline API — Grouping

`getCorrelationChain()`, `getActivityThread()`, `renderTimelineEvent()`

## 19. Security — Ownership

`assertActivityEventOwned()` in `src/lib/auth/ownership.ts`

## 20. Security — Visibility

User lists filter to `USER` and `PROFILE` visibility only.

## 21. Security — Audit

Delete operations audited via `auditSensitiveMutation`.

## 22. Security — Scoping Fix

`getRecentTimeline(userId)` now requires user ID (was unscoped).

## 23. Indexes

6 composite indexes on `ActivityEvent` for feed, filters, correlation, threads, types, sources.

## 24. Cursor Pagination

`listTimelineEvents` uses cursor on `id` with `createdAt DESC` ordering.

## 25. Connector Integration

`executeConnector()` publishes `connector.sync.completed` / `connector.sync.failed` events.

## 26. Opportunity Integration

Opportunity detail page reads canonical activity thread with legacy fallback.

## 27. UI — Activity Timeline

New `/timeline` page with category filters, search, rich metric display.

## 28. UI — Opportunity History

`TimelineView` updated for canonical event type labels.

## 29. Verification Command

`npm run verify:timeline` — checks direct writes, duplicate publishers, indexes, catalog.

## 30. Unit Tests

`src/lib/timeline/timeline.test.ts` — 8 scenarios including scaled benchmark.

## 31. Integration Tests

`src/lib/security/timeline.test.ts` — 4 ownership/visibility scenarios.

## 32. E2E Tests

`e2e/timeline.spec.ts` — 3 scenarios.

## 33. Documentation

Architecture, Event Catalog, Publisher Guide, Migration Report, Performance Report, Inventory.

## 34. Legacy Table Policy

`TimelineEvent` retained; no new direct writes. `legacyTimelineId` FK reserved.

## 35. InteractionEvent Policy

Retained — behavior analytics separate from activity timeline.

## 36. Performance — Scaled Benchmark

200-event batch publish under 60s in unit test.

## 37. Performance — Million Event

Full million-event benchmark scheduled for Phase 2H load testing.

## 38. Known Gaps

- Executive timeline (`/ecc/timeline`) still uses ECC aggregator (not yet migrated)
- Search execution events not yet auto-published
- Notification publish hook optional (future)

## 39. Files Added

- `src/lib/timeline/*` (11 files)
- `src/app/timeline/page.tsx`
- `scripts/verify-timeline.ts`
- `docs/timeline/*` (7 files)
- Tests: unit, security, e2e

## 40. Files Modified

- `prisma/schema.prisma` — ActivityEvent model + enums
- `src/lib/services/timeline.ts` — bus adapter
- `src/lib/connectors/service.ts` — timeline publish on sync
- `src/lib/auth/ownership.ts` — assertActivityEventOwned
- `src/app/opportunities/[id]/page.tsx` — canonical thread
- `package.json` — verify:timeline

## 41. Validation

| Check | Result |
|-------|--------|
| prisma generate | ✓ |
| typecheck | ✓ |
| unit tests | ✓ |
| integration | ✓ |
| verify:timeline | ✓ |
| verify:connectors | ✓ |
| verify:saved-searches | ✓ |

## 42. Architecture Freeze Note

Timeline platform frozen at `timeline-v1`. Changes post-RC require version bump.

## 43. Phase 2H Prerequisites

- Canonical timeline operational ✓
- Event catalog registered ✓
- Correlation ID infrastructure ✓
- Publisher guide documented ✓
- Verification command ✓

## 44. Handoff to Phase 2H

Phase 2H (Unified Workflow Engine) may use:

- `correlationId` for workflow chains
- `publishTimelineEvent` for step completion events
- `getCorrelationChain` for workflow visualization
- Event catalog for workflow step types

---

**PHASE 2H READY**

Unified Workflow Engine & Release Candidate may proceed.
