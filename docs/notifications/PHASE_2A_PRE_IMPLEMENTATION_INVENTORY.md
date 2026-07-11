# Phase 2A Pre-Implementation Inventory

Audit completed before canonical notification consolidation.

## Summary

| Model / System | User-facing feed? | Owner field | Migration decision |
|---|---|---|---|
| `Notification` (automation) | Yes (`/automations/notifications`) | `userId` | **Expand** → canonical model |
| `Alert` | Yes (`/alerts`) | via `opportunity.userId` | **Migrate** → canonical; stop writes |
| `ExecutiveNotification` | Yes (ECC) | `profileId` only | **Migrate** → canonical; stop writes |
| `Reminder` | Schedule only | none (via opportunity) | **Retain** schedule; publish on due |
| `RadarEvent` | Yes (`/radar/alerts`) | via opportunity/watchlist | **Retain** events; publish canonical |
| `AlertHistory` | Operational log | `profileId` | **Retain** delivery log |
| `PriceAlert` | Yes (`/marketplace/alerts`) | `profileId` | **Retain**; publish canonical |
| `ApprovalRequest` | Workflow state | via opportunity | **Retain**; publish canonical |

---

## `Notification` (pre-2A automation model)

- **Purpose:** Smart automation notifications (score, deadline, source review).
- **Owner:** `userId` (required).
- **Producers:** `createSmartNotification()` in `src/lib/services/automation.ts`.
- **Consumers:** `/automations/notifications`, ECC merged feed.
- **Status:** `isRead`, `isSuppressed`.
- **Dedupe:** Cooldown via `shouldSuppressNotification()` (in-memory recent query).
- **Migration:** Expand schema in place; map legacy rows with `migratedFrom: automation.Notification`.
- **Replacement:** Canonical `Notification` + `publishNotification()`.

---

## `Alert`

- **Purpose:** High-score and deadline-soon alerts from opportunity scoring.
- **Owner:** None on model; scoped via `opportunity.userId`.
- **Producers:** `processOpportunity()` in `src/lib/services/opportunity.ts`.
- **Consumers:** `/alerts`, `getAlerts()`, `markAlertRead()`.
- **Status:** `isRead` only.
- **Dedupe:** None.
- **Migration:** SQL migration to canonical with `dedupeKey: alert:{id}`, `migratedFrom: Alert`.
- **Replacement:** `publishNotification()`; `/alerts` redirects to `/notifications`.

---

## `ExecutiveNotification`

- **Purpose:** ECC priority alerts (deadlines, applications, reports).
- **Owner:** `profileId` (resolved to `userId` via profile).
- **Producers:** `seedEccData()` synthetic seed.
- **Consumers:** `getExecutiveNotifications()`, ECC dismiss/snooze.
- **Status:** `isRead`, `isDismissed`, `snoozedUntil`.
- **Migration:** SQL migration with `dedupeKey: ecc:{id}`; seed publishes canonical notifications.
- **Replacement:** Canonical service; ECC reads `listActiveNotifications()`.

---

## `Reminder`

- **Purpose:** Scheduled follow-up / deadline reminder records.
- **Owner:** None; linked via `opportunityId`.
- **Producers:** `createReminder()`, `scheduleDeadlineReminders()`.
- **Consumers:** `/automations/reminders`, dashboard due reminders.
- **Status:** `isCompleted`.
- **Migration:** Retain as schedule source of truth.
- **Replacement:** `publishDueReminderNotifications()` on due check.

---

## `RadarEvent`

- **Purpose:** Watchtower change detection events.
- **Owner:** Implicit via opportunity / watchlist profile.
- **Producers:** `createRadarEvent()` in `src/lib/services/radar.ts`.
- **Consumers:** `/radar/alerts` (event history).
- **Status:** `isRead`, `isSuppressed`, `isDelivered`.
- **Migration:** Retain events; publish `RADAR_CHANGE_DETECTED` canonical notification.
- **Replacement:** Radar event history page; notifications in `/notifications?category=RADAR`.

---

## `PriceAlert`

- **Purpose:** Marketplace price-drop / deal alerts.
- **Owner:** `profileId`.
- **Producers:** `analyzeAndRateListing()`, wishlist matching.
- **Consumers:** `/marketplace/alerts`.
- **Migration:** Retain operational records; publish `MARKETPLACE_PRICE_ALERT`.
- **Replacement:** Canonical notification with `dedupeKey: price-alert:{id}`.

---

## `ApprovalRequest`

- **Purpose:** Automation approval workflow state.
- **Owner:** via `opportunity.userId`.
- **Producers:** `createApprovalRequest()`.
- **Consumers:** `/automations/approvals`, decision queue.
- **Migration:** Retain workflow model; publish `APPROVAL_REQUIRED`.
- **Replacement:** Canonical notification linked via `sourceType: APPROVAL`.

---

## Routes

| Route | Decision |
|---|---|
| `/notifications` | **Primary** canonical Notification Center |
| `/alerts` | **Redirect** → `/notifications` |
| `/automations/notifications` | **Redirect** → `/notifications?category=AUTOMATION` |
| `/radar/alerts` | **Retain** as radar event history (not duplicate feed) |
| `/automations/reminders` | **Retain** as schedule management |
| `/marketplace/alerts` | **Retain** operational view; canonical feed also has price alerts |

---

## Services consolidated

| Legacy API | Replacement |
|---|---|
| `createSmartNotification()` | `publishNotification()` |
| `getNotifications()` | `listActiveNotifications()` |
| `markNotificationRead(id)` | `markNotificationRead(userId, id)` |
| `getAlerts()` | `listNotifications({ category: [OPPORTUNITY, DEADLINE] })` |
| `getExecutiveNotifications()` | `listActiveNotifications()` |
| `dismissNotification(id)` (ECC) | `dismissNotification(userId, id)` |
| `snoozeNotification(id, until)` (ECC) | `snoozeNotification(userId, id, until)` |

---

## Security notes preserved

- All mutations require `requireAuthContext()`.
- Notification access uses `assertNotificationOwned(userId, id)`.
- Queries scoped by `userId` — no `findUnique({ id })` without ownership.
- Bulk archive emits audit events.
- Metadata sanitized via `sanitizeNotificationMetadata()`.
