# Authentication Architecture — Phase 1

## Selected approach

**Auth.js v5** (`next-auth@5.0.0-beta.30`) with a **Credentials** provider and **JWT session strategy**.

### Why this fits LootFinder

- Next.js App Router project already on the Next.js 15 stack; Auth.js is the maintained successor to NextAuth and integrates with App Router middleware and server actions.
- No competing auth system was present in the repository before Phase 1.
- Credentials + bcrypt supports a deterministic development seed account without OAuth complexity (OAuth connectors are explicitly out of scope).
- JWT sessions avoid coupling every request to database session rows while still validating identity server-side via `auth()` in middleware and server code.
- A test-only principal override (`setTestAuthPrincipal`) allows Vitest to exercise auth boundaries without loading the full Auth.js runtime.

## Canonical principal

```ts
type AuthenticatedPrincipal = {
  userId: string;
  email?: string;
  role: UserRole;
  name?: string | null;
};
```

Extended request context:

```ts
type AuthContext = AuthenticatedPrincipal & { profileId: string | null };
```

## Server-only helpers (`src/lib/auth/`)

| Helper | Purpose |
|--------|---------|
| `getOptionalUser()` | Returns principal or `null` |
| `requireUser()` | Throws `AuthError` (401) if unauthenticated |
| `requireRole(...roles)` | Throws `AuthError` (403) if role insufficient |
| `requireAuthContext()` | `requireUser()` + active `profileId` |
| `resolveUserId()` | Convenience for server components (`scoping.ts`) |

Session parsing is centralized in `src/lib/auth/session.ts`. Individual modules must not parse cookies or JWTs directly.

## Route protection

`src/middleware.ts` wraps Auth.js middleware and redirects anonymous users to `/sign-in`.

**Public paths (explicit allowlist):**

- `/sign-in`
- `/api/auth/*` (Auth.js callbacks and session endpoints)
- Next.js static assets (`/_next/*`, favicons, static file extensions)

All other application routes default to **protected**.

## Server action protection

All **88** server actions in `src/app/actions.ts` call `requireAuthContext()` as their first step. Sensitive mutations additionally call ownership assertions from `src/lib/auth/ownership.ts`.

## Development seed user

| Field | Value |
|-------|-------|
| ID | `seed-dev-user-001` |
| Email | `dev@lootfinder.local` |
| Password | `SEED_USER_PASSWORD` env var (default `devpassword`) |
| Role | `ADMIN` |

Created idempotently by:

1. Migration backfill (`20260710233932_phase1_security_foundation`)
2. `ensureSeedUser()` in `src/lib/auth/seed-user.ts`
3. `npm run db:seed`

**No production bypass.** Seed credentials are for local development only.

## Environment variables

```env
AUTH_SECRET=...          # openssl rand -hex 32
SEED_USER_PASSWORD=...   # local dev only
DATABASE_URL=...
```

## Audit events

Sign-in success/failure and authorization denials are recorded via `SecurityAuditEvent` (`src/lib/auth/audit.ts`).

## Known limitations (Phase 1)

- JWT sessions are not revocable without additional infrastructure (Phase 2+ consideration).
- No MFA, password reset, or account registration UI.
- Profile-scoped models without `userId` rely on profile ownership checks through services; full profile-chain hardening continues in services that use `resolveUserId()` internally.
