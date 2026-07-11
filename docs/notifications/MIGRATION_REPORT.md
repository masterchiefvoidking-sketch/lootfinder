# Phase 2A Migration Report

## Migration applied

`prisma/migrations/20260711040300_phase2a_canonical_notifications/migration.sql`

## Source records

| Legacy model | Records at migration | Migrated to canonical |
|---|---:|---:|
| `Notification` (automation) | existing rows | in-place expansion |
| `Alert` | 6 | 6 (`migratedFrom: Alert`) |
| `ExecutiveNotification` | 3 | 0 (seed republished via canonical API) |

## Verification (`npm run verify:notifications`)

```json
{
  "legacyRecordsFound": { "Alert": 6, "ExecutiveNotification": 3 },
  "legacyRecordsMigrated": { "Alert": 6, "ExecutiveNotification": 0, "automationNotification": 0 },
  "canonicalRecordsCreated": 6,
  "ownershipFailures": 0,
  "duplicateKeys": 0
}
```

## Field mapping

| Legacy | Canonical |
|---|---|
| `Alert.opportunityId` | `sourceId`, `opportunityId`, `actionUrl` |
| `Alert.isRead` | `isRead`, `readAt` |
| `ExecutiveNotification.profileId` | `profileId` |
| `ExecutiveNotification.isDismissed` | `dismissedAt` |
| `ExecutiveNotification.snoozedUntil` | `snoozedUntil` |
| `Notification.sourceId` (Source FK) | `legacySourceId` |

## Synthetic data

ECC demo notifications now publish through `publishNotification()` with `migratedFrom: ExecutiveNotification` dedupe keys instead of writing to `ExecutiveNotification`.

## Idempotency

Re-running migration SQL is not supported (table recreation). Verification script guards duplicate `dedupeKey` pairs post-migration.

## Ownership failures

Alerts without resolvable `opportunity.userId` were excluded from migration (`WHERE o.userId IS NOT NULL`).
