# Notification State Machine

Status is derived from timestamps (not stored as enum):

| Derived status | Condition |
|---|---|
| `EXPIRED` | `expiresAt <= now` |
| `ARCHIVED` | `archivedAt` set |
| `DISMISSED` | `dismissedAt` set |
| `SNOOZED` | `snoozedUntil > now` |
| `READ` | `isRead` or `readAt` set |
| `UNREAD` | default active state |

## Allowed transitions

```
UNREAD → READ | SNOOZED | DISMISSED | ARCHIVED | EXPIRED
READ → UNREAD | SNOOZED | DISMISSED | ARCHIVED | EXPIRED
SNOOZED → UNREAD | READ | DISMISSED | ARCHIVED | EXPIRED
DISMISSED → ARCHIVED
ARCHIVED → UNREAD (restore)
EXPIRED → (terminal)
```

## Active feed rules

Included in default feeds and unread count when:

- Not archived
- Not dismissed
- Not expired
- Not currently snoozed (`snoozedUntil` null or past)
- Not suppressed (`isSuppressed = false`)

## Invalid transitions (rejected)

- `EXPIRED → SNOOZED`
- `ARCHIVED → DISMISSED` without restore
- Snooze on expired notifications

Implementation: `src/lib/notifications/state-machine.ts`
