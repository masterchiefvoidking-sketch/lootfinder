# Publisher Guide

## Rule: No Direct Writes

**Never** call `prisma.activityEvent.create()` outside `src/lib/timeline/bus.ts`.

All modules publish through:

```typescript
import { publishTimelineEvent } from "@/lib/timeline";
```

Or domain helpers from `src/lib/timeline/publishers.ts`.

## Basic Publish

```typescript
import { publishTimelineEvent } from "@/lib/timeline";
import { newCorrelationId, threadIdFor } from "@/lib/timeline/correlate";

const correlationId = newCorrelationId();

await publishTimelineEvent({
  userId,
  category: "FUNDING",
  eventType: "funding.application.submitted",
  title: "Application submitted",
  summary: "Grant application sent to agency portal",
  source: { type: "opportunity", id: opportunityId },
  publisher: "funding",
  correlationId,
  threadId: threadIdFor("opportunity", opportunityId),
  deepLink: `/opportunities/${opportunityId}`,
  metadata: { status: "SUBMITTED", deadline: "2026-08-15" },
});
```

## Domain Publishers

| Helper | Module |
|--------|--------|
| `publishDiscoveryEvent` | Discovery |
| `publishSearchEvent` | Search |
| `publishFundingEvent` | Funding |
| `publishConnectorTimelineEvent` | Connectors |
| `publishVerificationTimelineEvent` | Verification |
| `publishNotificationTimelineEvent` | Notifications |
| `publishRadarTimelineEvent` | Radar |
| `publishAutomationTimelineEvent` | Automation |
| `publishSecurityTimelineEvent` | Security |

## Legacy Adapter

Opportunity-scoped services continue using:

```typescript
import { recordTimelineEvent } from "@/lib/services/timeline";

await recordTimelineEvent(opportunityId, "NOTE_ADDED", "Note added");
```

This resolves `userId` from the opportunity and publishes through the bus.

## Correlation Best Practices

1. Generate `newCorrelationId()` at workflow start (e.g. opportunity discovered)
2. Pass the same ID through verification, project creation, funding, submission
3. Use `getCorrelationChain(userId, correlationId)` to display the full workflow

## Visibility

| Level | Use |
|-------|-----|
| `USER` | Default — visible in user timeline |
| `PROFILE` | Profile-scoped activity |
| `HIDDEN` | User-owned but not listed |
| `INTERNAL` | Admin/internal diagnostics |
| `SYSTEM` | System-only events |

## Checklist for New Event Types

1. Add definition to `EVENT_CATALOG` in `catalog.ts`
2. Set `defaultSeverity`, `defaultPriority`, `renderHints` as needed
3. Add publisher call in the originating module
4. Run `npm run verify:timeline`
