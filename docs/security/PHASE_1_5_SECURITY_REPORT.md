# Phase 1.5 Security Report — Ownership Hardening

**Branch:** `cursor/phase-1-5-ownership-hardening-2f90`  
**Date:** 2026-07-11

## Summary

Phase 1.5 closes ownership-chain gaps, standardizes authorization errors and audit events, hardens profile-scoped services, and adds browser-level security tests.

## Ownership helpers added/extended

- `AuthorizationError` with safe reason codes (`src/lib/auth/authorization.ts`)
- Chain helpers: `assertProjectTaskOwned`, `assertDocumentVersionOwned`, `assertWatchlistOwned`, `assertIncomeRecordOwned`, `assertSavingsRecordOwned`, `assertSavedSearchOwned`, `assertAutomationOwned` (alias)
- Profile scoping: `resolveOwnedProfileId`, `requireProfileScope`, `whereProfileOwned`
- System context: `SystemExecutionContext` (`src/lib/auth/system-context.ts`)

## Profile-scoped services audited

| Service | Status |
|---------|--------|
| vault.ts | Hardened — profile scope + document/application ownership |
| wealth.ts | Hardened — profile scope + financial ownership + export audit |
| radar.ts | Hardened — profile scope + watchlist ownership |
| marketplace.ts | Hardened — profile scope on user interactions |
| funding.ts | Hardened — project ownership + export audit |
| planner.ts | Hardened — project/task ownership |
| discovery.ts | Hardened — profile scope + search ownership + delete/export audit |
| ecc.ts | Partial — daily briefing + priority scores scoped; weekly aggregates documented |
| intelligence.ts | Partial — export scoped; `IntelligenceGoal` lacks `userId` |
| vee.ts | Hardened — verify/dashboard scoped by `userId` |

## Audit events

Canonical `recordSecurityEvent` with outcomes `SUCCESS` | `DENIED` | `FAILED`.  
High-risk mutations use `recordSecurityEventRequired`.

See `AUDIT_EVENT_CATALOG.md`.

## Tests added

| Suite | Count |
|-------|------:|
| Integration (`src/lib/security/security.test.ts`) | 19 |
| Query scope guard | 1 |
| E2E (`e2e/security.spec.ts`) | 7 scenarios |

**Total unit tests:** 470 passing

## Prisma query audit

`docs/security/PRISMA_QUERY_OWNERSHIP_AUDIT.md` — 487 queries scanned (generated via `node scripts/generate-prisma-query-audit.mjs`).

## Validation

| Command | Result |
|---------|--------|
| `npm run typecheck` | Pass |
| `npm run test` | Pass (470) |
| `npm run test:integration` | Pass (20) |
| `npm run test:e2e` | Pass (7) |
| `npm run build` | Pass |

## Edge middleware fix

Split `auth.config.ts` (edge-safe) from `auth.ts` (Prisma credentials) so middleware no longer loads Prisma on Edge runtime.

## Remaining security risks

1. `IntelligenceGoal` model has no `userId` — goals are not DB-tenant-isolated
2. ECC executive aggregates (weekly report, timeline) — not fully user-scoped
3. OIN/network graph services — catalog-style global reads (authenticated only)
4. JWT session revocation not implemented
5. No MFA / registration / password reset

## Phase 2 readiness

```text
PHASE 2 READY
```

Profile-chain enforcement is substantially complete for user-facing data paths. Remaining gaps are documented and do not block canonical notification consolidation, provided Phase 2 continues ownership assertions on merged code paths.

**Recommended first Phase 2 step:** Canonical Notifications (2A) with `userId` on all notification writes.
