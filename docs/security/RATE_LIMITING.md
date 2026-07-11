# Rate Limiting — Campaign 3

## Implemented

| Endpoint | Limit | Window | Storage |
|----------|-------|--------|---------|
| Sign-in (per email) | 10 attempts | 15 minutes | In-process Map |

Implementation: `src/lib/security/rate-limit.ts`  
Enforcement: `src/auth.ts` `authorize()` callback

## Notification Burst Limit (pre-existing)

- Max 10 notifications per cooldown window per user (`src/lib/automation/notifications.ts`)

## Not Yet Limited

| Endpoint | Recommendation |
|----------|----------------|
| Search execution | Per-user throttle in Campaign 4 |
| Connector manual sync | `SECURITY_LIMITS.connectorSyncCooldownMs` defined — wire in action |
| File import | Size limit only (2MB) |
| Export bulk | Audit + future rate limit |

## Production Note

In-memory rate limits reset on process restart and do not share across replicas. Use Redis or edge rate limiting for multi-instance production.
