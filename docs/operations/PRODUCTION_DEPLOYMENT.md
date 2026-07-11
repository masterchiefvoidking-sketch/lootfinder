# Production Deployment

**Status:** Pre-release checklist — execute only after `V1_RELEASE_AUDIT.md` go decision.

## Prerequisites

- [ ] `validate:campaign-7` passes on release commit
- [ ] Database migrations reviewed and tested
- [ ] Environment variables documented in `.env.example`
- [ ] Backup strategy confirmed

## Environment

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Primary database |
| `AUTH_SECRET` | Session signing |
| `NEXTAUTH_URL` | Canonical app URL |

See `.env.example` for full list.

## Deployment steps

1. **Freeze** feature branch → `release/v1.0`
2. **Tag** `v1.0.0` on validated commit
3. **Migrate** `npx prisma migrate deploy`
4. **Build** `npm run build`
5. **Start** `npm run start` (or platform equivalent)
6. **Smoke test** sign-in, `/field`, copilot, reports
7. **Monitor** sync failures, connector health, error logs (first 24h)

## Post-deploy verification

```bash
npm run verify:all
npm run verify:operations
```

Run against production smoke endpoints where applicable.

## Rollback

See `ROLLBACK_PLAN.md`.

## Not in v1.0 scope

- Native mobile apps (PWA only)
- Push notification delivery (architecture only)
- Cloud OCR / native barcode SDK
- Distributed rate limiting (Redis)
