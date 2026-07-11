# Threat Model — Campaign 3

## Assets

| Asset | Sensitivity |
|-------|-------------|
| Financial records (income, savings, ROI) | High |
| Verification evidence | High |
| Vault documents (metadata) | High |
| Opportunities & projects | Medium |
| Timeline / activity events | Medium |
| Connector configurations | Medium |
| Saved searches | Medium |
| User credentials | Critical |

## Attackers

1. **Anonymous** — unauthenticated HTTP requests
2. **Authenticated peer** — User B targeting User A's resources (IDOR)
3. **Credential attacker** — brute-force sign-in
4. **Malicious importer** — oversized or crafted import payloads
5. **Future connector attacker** — SSRF via URL targets (when fetch enabled)

## Trust Boundaries

```
Browser (untrusted)
    ↓ HTTPS
Next.js Middleware (auth gate + headers)
    ↓
Server Actions (requireAuthContext + ownership)
    ↓
Services (userId/profile scoping)
    ↓
Prisma / SQLite (data store)
```

## Entry Points

- `/sign-in` — credentials
- Server actions (`src/app/actions.ts`) — primary mutation surface
- `/api/auth/*` — Auth.js handlers
- Connector file import (pasted text)
- URL capture (manual, no server fetch)

## Privilege Boundaries

| Role | Capabilities |
|------|--------------|
| USER | Own data only |
| ADMIN | Source review approve/reject (global queue) |

## External Dependencies

- npm packages (supply-chain risk)
- SQLite / future PostgreSQL
- No third-party auth/OAuth in V1

## Authentication Boundaries

- JWT required for all app routes except `/sign-in`, `/api/auth`, static assets

## File Boundaries

- No binary upload to server in V1 vault flow
- Import content size-limited server-side

## Import Boundaries

- Content parsed server-side; userId scoped
- No arbitrary code execution from imports

## Timeline Boundaries

- `ActivityEvent.userId` required; list queries filter by user

## Connector Boundaries

- Compliance gate blocks prohibited collection methods
- Mock connectors blocked in production
- Raw credential storage blocked in production

## Verification Boundaries

- Evidence scoped to opportunity ownership chain

## Financial Boundaries

- Income/savings scoped via profile → user

## Assumptions

- `AUTH_SECRET` is unique per environment
- Production runs behind HTTPS (HSTS enabled when `NODE_ENV=production`)
- Single-process rate limiting acceptable for V1 RC; Redis needed for horizontal scale
