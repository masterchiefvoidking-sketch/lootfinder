# Phase 1 Security Report — LootFinder V1

**Branch:** `cursor/phase-1-security-foundation-2f90`  
**Status:** Phase 1 security foundation implemented  
**Date:** 2026-07-10

## Executive summary

Phase 1 establishes authentication, tenant scoping, and truthful security labeling across LootFinder. Auth.js (Credentials + JWT) protects routes and all 88 server actions. User-owned models received `userId` (and profile relations where appropriate). Cross-user isolation tests pass. Runtime seed-on-read was removed from ECC and VEE production paths.

**LootFinder is not claimed production-secure.** Remaining risks are documented below.

## Authentication architecture

See [AUTH_ARCHITECTURE.md](./AUTH_ARCHITECTURE.md).

- **Library:** Auth.js v5 (`next-auth@5.0.0-beta.30`)
- **Provider:** Credentials + bcrypt (`bcryptjs`)
- **Session:** JWT, validated server-side via `auth()` / `requireUser()`
- **Seed user:** `seed-dev-user-001` / `dev@lootfinder.local`

## Route protection

| Metric | Count |
|--------|------:|
| App `page.tsx` routes | 83 |
| Public routes | 1 (`/sign-in`) |
| Protected routes (middleware) | 82 |
| Public API prefixes | `/api/auth/*` |

Middleware: `src/middleware.ts` — anonymous users redirected to `/sign-in` with `callbackUrl`.

## Server actions

| Metric | Count |
|--------|------:|
| Total inventoried | 88 |
| Authenticated (`requireAuthContext`) | 88 |
| Public | 0 |

Full inventory: [SERVER_ACTION_AUDIT.md](./SERVER_ACTION_AUDIT.md).

## Schema / migration

**Migration:** `20260710233932_phase1_security_foundation`

### New models
- `User`, `Account`, `Session`, `VerificationToken`, `SecurityAuditEvent`

### Models with `userId` added (critical)
- `UserProfile`, `Opportunity`, `SavedLoot`, `Project`, `Connector`, `AutomationRule`, `Notification`, `ImportDraft`, `SavedOpportunityFilter`

### Singleton-per-user conversions
- `IntelligenceSettings`, `LearnedPreferences`, `AutomationSettings` → `userId` unique

### Truthfulness renames
- `VaultDocument.isEncryptedReady` → `encryptionImplemented` (default `false`)
- `ConnectorCredential.encryptedToken` → `credentialFingerprint`

Legacy rows backfilled to `seed-dev-user-001`.

## Ownership model

See [DATA_OWNERSHIP_MATRIX.md](./DATA_OWNERSHIP_MATRIX.md) and [AUTHORIZATION_MATRIX.md](./AUTHORIZATION_MATRIX.md).

Primary chains:
- `User → Opportunity / Project / Connector / Notification / …`
- `User → UserProfile → profile-scoped wealth, vault, radar, marketplace interactions`

Sources and registry entries remain **system/catalog** data (authenticated read, not user-owned).

## Truthfulness remediation

| Area | Change |
|------|--------|
| Connectors | SHA-256 fingerprint renamed; production blocks raw secret persistence |
| Vault | `encryptionImplemented: false`; UI labels must not claim encryption |
| VEE | Synthetic conflicts removed from `verifyOpportunity`; demo data only in `seedVeeData` |
| Seed-on-read | Removed `seedEccData()` / `seedVeeData()` from page-load paths |

## Seed-on-read removals

- `getExecutiveDashboard` no longer calls `seedEccData()`
- Verification dashboard no longer injects synthetic conflicts on verify
- All demo data via `npm run db:seed` only

## Security tests

**File:** `src/lib/security/security.test.ts`  
**Command:** `npm run test:integration`

| Test area | Coverage |
|-----------|----------|
| Cross-user opportunity | Deny User B → User A opportunity |
| Cross-user project | Deny |
| Cross-user connector | Deny |
| `processOpportunity` | Assigns `userId` |
| `verifyOpportunity` | No synthetic conflicts |
| `runAutomationCycle` | User-scoped |
| Test principal override | `setTestAuthPrincipal` |

**Multi-user fixtures:** User A and User B with profiles, opportunities, projects, connectors, import drafts.

**Unit tests:** 458 passing (`npm run test`).

## Validation results

| Command | Result |
|---------|--------|
| `npm run db:generate` | Pass (via build/postinstall) |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass (0 errors, pre-existing warnings) |
| `npm run test` | Pass — 458 tests |
| `npm run test:integration` | Pass — 8 tests |
| `npm run build` | Pass |

## Remaining security risks (Phase 1 gaps)

1. **Profile-scoped models** without direct `userId` still rely on service-layer `profileId` resolution; not every read path has explicit `assertProfileOwned`.
2. **Audit coverage** — `auditMutation` imported in actions but not applied to every sensitive mutation uniformly.
3. **Some server components** call services using internal `resolveUserId()` rather than explicit page-level scoping (defense-in-depth opportunity).
4. **JWT sessions** — no server-side revocation list.
5. **Connector credentials** — production persistence blocked; reversible encryption deferred.
6. **File vault** — metadata-only; no encrypted file storage.
7. **No E2E middleware test** for anonymous page access (middleware enforced at runtime).
8. **Password management** — no reset, registration, or MFA.

## Phase 2 recommendation

Proceed in this order (per architecture freeze):

1. Canonical notifications
2. Canonical user ranking via `rankForUser()`
3. Canonical ROI calculations
4. Verification ownership cleanup
5. Saved-search consolidation
6. Connector registry consolidation
7. Timeline unification
8. Project workspace unification

Before consolidation, consider hardening profile-chain ownership assertions on all profile-scoped services and expanding audit event coverage for exports and deletions.

## Completion gate checklist

| Gate | Status |
|------|--------|
| Authentication implemented | ✅ |
| Protected routes reject anonymous | ✅ (middleware) |
| All server actions inventoried | ✅ (88) |
| Sensitive actions enforce auth | ✅ (88/88) |
| User-owned mutations enforce ownership | ✅ (core paths + tests) |
| Cross-user isolation tests | ✅ |
| SavedLoot global flaw fixed | ✅ (`userId`) |
| Demo data → seed user | ✅ |
| Runtime seed-on-read removed | ✅ |
| Fake VEE evidence tagged/removed | ✅ |
| Hashing not labeled encryption | ✅ |
| Vault claims truthful | ✅ |
| Critical service security tests | ✅ (partial — 3 services) |
| Migrations committed | ✅ |
| Full validation passes | ✅ |
| Documentation accurate | ✅ |
