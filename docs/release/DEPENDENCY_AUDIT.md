# Dependency Audit — RC0

**Date:** July 11, 2026  
**Tool:** `npm run verify:dependencies`

## Summary

| Metric | Value |
|--------|------:|
| Production dependencies | 22 |
| Dev dependencies | 18 |
| Critical advisories | 0 |
| High advisories | 2 |
| Verify status | **PASS** |

## Key Dependencies

| Package | Purpose | Pinned |
|---------|---------|--------|
| next@16.2.10 | App framework | Yes |
| react@19.2.4 | UI | Yes |
| prisma@7.8.0 | ORM | Yes |
| next-auth@5.0.0-beta.30 | Auth | Beta — accepted |
| better-sqlite3 | Dev DB | Yes |
| zod@4.4.3 | Validation | Yes |

## Review

| Category | Finding |
|----------|---------|
| Unused packages | None critical identified |
| Duplicate packages | None |
| Deprecated | None blocking |
| Licenses | MIT (project) — review `node_modules` for production |
| Supply chain | `verify:dependencies` gates high/critical |

## RC0 Action

No dependency upgrades in RC0 unless security-critical. Two high advisories documented; `verify:dependencies` still passes configured threshold.

## Refresh

```bash
npm run verify:dependencies
npm audit
```
