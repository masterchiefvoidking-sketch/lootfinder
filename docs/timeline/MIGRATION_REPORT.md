# Timeline Migration Report

## Legacy → Canonical

### Before

- `recordTimelineEvent()` wrote directly to `TimelineEvent` table
- `getRecentTimeline()` had no user scope
- Multiple modules each logged history differently

### After

- `recordTimelineEvent()` publishes to `ActivityEvent` via event bus
- `getRecentTimeline(userId)` returns user-scoped canonical events
- `getOpportunityTimeline(userId, opportunityId)` replaces raw `timelineEvents` include where possible

### Legacy Table Retention

`TimelineEvent` model is **retained** for backward compatibility. New writes do not create `TimelineEvent` rows directly — only `ActivityEvent` via bus.

`ActivityEvent.legacyTimelineId` FK reserved for future dual-write migration if needed.

### Migrated Publishers

| Module | Status |
|--------|--------|
| opportunity.ts | Via `recordTimelineEvent` adapter |
| notes.ts | Via adapter |
| checklist.ts | Via adapter |
| attachments.ts | Via adapter |
| reminders.ts | Via adapter |
| automation.ts | Via adapter |
| analyst.ts | Via adapter |
| connectors/service.ts | `publishConnectorTimelineEvent` on sync |

### UI Migration

- `/timeline` — new canonical activity page
- Opportunity detail — prefers `ActivityEvent` thread, falls back to legacy `timelineEvents`

### Verification

```bash
npm run verify:timeline
```

Checks: no direct writes, no duplicate publishers, indexes present, catalog valid.
