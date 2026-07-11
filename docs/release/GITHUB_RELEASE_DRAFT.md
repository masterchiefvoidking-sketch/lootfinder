# GitHub Release Draft — v1.0.0-rc1

**Status:** Draft prepared  
**Tag:** `v1.0.0-rc1` @ `e5f0630`  
**Type:** Pre-release

## Title

LootFinder v1.0.0-rc1 — Engineering Release Candidate

## Body

### Executive Summary

LootFinder V1 is feature-complete and engineering-certified on `main`. This pre-release candidate integrates 41 commits of development (MVP through Campaign 7 + RC0) into a single certified product.

**Production `v1.0.0` requires Campaign 7 operational pilot evidence.**

### Major Capabilities

- Opportunity discovery, scoring, ranking, pipeline
- Source engine, connectors, verification, financial truth
- Timeline, notifications, projects, marketplace, vault
- LootLord AI copilot (grounded)
- Business wealth / contractor OS
- Mobile field operations (offline, sync, capture)
- Security hardening, UX polish, performance limits

### Architecture

Canonical systems verified via 23 `verify:*` scripts. See `docs/release/SINGLE_SOURCE_OF_TRUTH_AUDIT.md`.

### Security

0 critical advisories. Campaign 3 auth, ownership, headers. Accepted debt documented.

### Performance

Benchmark pass on main. Timeline pagination ~5ms at small scale.

### Test Counts

- Unit: 626
- Integration: 69
- E2E: 44

### Setup

```bash
git clone https://github.com/masterchiefvoidking-sketch/lootfinder
cd lootfinder
git checkout v1.0.0-rc1
npm install
cp .env.example .env
npx prisma migrate deploy
npm run db:seed
npm run build
npm run start
```

Sign in: `dev@lootfinder.local` / `devpassword`

### Migration Notes

26 Prisma migrations. Run `npx prisma migrate deploy` on production.

### Known Limitations

See `docs/release/KNOWN_LIMITATIONS.md`

### Pilot Instructions

Minimum 7 days real-world use. See `docs/release/OPERATIONAL_PILOT_PLAN.md`.

### Production Promotion

Blocked until operational evidence reviewed. See `docs/operations/V1_RELEASE_AUDIT.md`.

---

**This is a pre-release. Not the latest stable production release.**
