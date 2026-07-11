# Database Audit — RC0

**Date:** July 11, 2026

## Schema Summary

| Metric | Value |
|--------|------:|
| Prisma models | 171 |
| Enums | 117+ |
| Migrations | 26 |
| Provider | SQLite (dev), Postgres-ready |

## Health

| Check | Status |
|-------|--------|
| Migration order | ✅ Chronological in `prisma/migrations/` |
| Foreign keys | ✅ Prisma relations defined |
| Cascade rules | ✅ `onDelete` specified on relations |
| Indexes | ✅ Common query paths indexed |
| Seed consistency | ✅ `prisma/seed.ts` idempotent for dev user |
| Orphaned models | ⚠️ Some legacy models retained for compatibility — no runtime orphans detected |

## Recent Campaign Migrations

- `20260711180000_campaign6_mobile_field` — FieldCapture sync, conflicts
- `20260711160000_campaign5_business_wealth` — Business vendor, bundles
- Campaign 3 security — `IntelligenceGoal.userId`, audit events

## Commands

```bash
npx prisma migrate dev    # development
npx prisma migrate deploy # production
npx prisma studio         # inspect data
npm run db:seed           # seed dev user
npm run db:reset          # destructive reset
```

## Issues

None blocking RC0. Scale testing at 100k+ rows not performed.
