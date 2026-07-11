# Security Baseline — Campaign 3

**Captured:** Campaign 3 production security hardening  
**Version:** `sec-v1`

---

## Authentication Model

- **Provider:** Auth.js v5 with Credentials (email + password)
- **Session:** JWT strategy, 7-day `maxAge`
- **Password:** bcrypt hashing via `bcryptjs`
- **Sign-in audit:** `auth.sign_in`, `auth.sign_in_failed`, `auth.sign_in_rate_limited`
- **Rate limit:** 10 attempts / 15 minutes per email (in-process)

## Authorization Model

- **Middleware:** Redirects unauthenticated users to `/sign-in`
- **Server actions:** All mutations require `requireAuthContext()` except `signInAction`
- **Ownership:** `assert*Owned()` helpers before cross-tenant mutations
- **Admin:** `requireRole("ADMIN")` for source review approve/reject

## Ownership Model

- User-scoped: opportunities, projects, connectors, notifications, saved searches, timeline events
- Profile-scoped: vault documents, income, funding, watchlists
- **Campaign 3 fix:** `IntelligenceGoal` now includes `userId` FK

## Session Model

- JWT stored in HTTP-only session cookie (Auth.js default)
- No server-side session revocation (documented limitation)
- `trustHost: true` for deployment flexibility — restrict hosts in production ingress

## Token Model

- JWT signed with `AUTH_SECRET`
- Payload includes `id`, `role`, standard session claims

## File Handling

- Vault upload: metadata-only (no binary storage in V1)
- Connector import: pasted text content with 2MB size cap
- `saveFileAttachment` exists but unwired; would write to `public/uploads` if enabled

## Import Handling

- `processFileImportAction` enforces filename length and content size limits
- User-scoped via `ctx.userId` in connector import job

## Secret Storage

- `AUTH_SECRET`, `DATABASE_URL`, `SEED_USER_PASSWORD` via environment variables
- Connector credentials: fingerprint-only; raw secrets blocked in production
- Audit metadata sanitization blocks passwords/tokens in `recordSecurityEvent`

## Logging

- Security events → `SecurityAuditEvent` table
- Application logs must not include secrets (reviewed in logging audit)

## Backups

- SQLite file (`dev.db`) — production should use managed PostgreSQL with automated backups
- No automated backup job in application (documented)

## Recovery

- `prisma migrate` for schema rollback
- Import failures: connector job status tracking
- No hot-standby replication in V1

## Threat Assumptions

- Authenticated users may attempt IDOR against predictable CUIDs
- Attackers may brute-force credentials
- Malicious pasted import content may attempt injection
- Future connector URL fetch could enable SSRF if not gated
- Multi-tenant isolation is single-user-per-account (org boundaries future-ready via profile scoping)
