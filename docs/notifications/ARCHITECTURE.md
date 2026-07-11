# Canonical Notification Architecture

## Overview

LootFinder Phase 2A consolidates fragmented alerting into one `Notification` model and `src/lib/notifications/` service layer.

## Components

| Layer | Path | Role |
|---|---|---|
| Model | `prisma/schema.prisma` → `Notification` | Single persisted record |
| Publisher | `src/lib/notifications/publisher.ts` | Internal `publishNotification()` API |
| Service | `src/lib/notifications/service.ts` | CRUD, state transitions, unread count |
| State machine | `src/lib/notifications/state-machine.ts` | Derived status + transition rules |
| Preferences | `src/lib/notifications/preferences.ts` | Per-user category/type prefs |
| UI | `src/app/notifications/page.tsx` | Notification Center |

## Data flow

```
Domain event (radar, automation, reminder, approval, …)
    ↓
publishNotification({ userId, type, category, dedupe, … })
    ↓
Notification (SQLite via Prisma)
    ↓
listNotifications / countUnreadNotifications
    ↓
Notification Center, ECC, nav unread
```

## Ownership

Every notification requires `userId`. Optional `profileId` filters ECC/profile views. All reads and mutations scope by authenticated `userId`.

## Deduplication

`@@unique([userId, dedupeKey])` prevents duplicate active keys per user. Updates refresh content on repeat publish; dismissed records are not revived unless `allowAfterDismissal`.

## Legacy systems

- **Removed as writers:** `Alert`, `ExecutiveNotification` (new records no longer created).
- **Retained:** `Reminder`, `RadarEvent`, `PriceAlert`, `ApprovalRequest` as domain/schedule models.
- **Migrated:** Existing `Notification`, `Alert`, `ExecutiveNotification` rows via SQL migration.

## Out of scope (Phase 2A)

Email, SMS, push, WebSockets — interfaces prepared via preferences only.
