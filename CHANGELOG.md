# Changelog

All notable changes to LootFinder are documented here.

## [1.0.0-rc1] — 2026-07-11 (Main Integration)

### Main-Branch Integration

- Complete LootFinder V1 stack (41 commits) integrated to `main` via `release/lootfinder-v1-rc1`
- PR stack #1–#37 superseded by final integration PR #38
- Tree-equivalent to RC0 certified commit `2841d42`
- GitHub Actions CI enabled
- Integration audit suite in `docs/release/`

### RC0 Certification (included)

- **Opportunity Engine** — Discovery, scoring (0–100 Loot Score), ranking, pipeline, watchlist
- **Source Engine** — Legal intake: manual, URL, CSV, newsletter, JSON, saved searches, review queue
- **Financial Truth** — Canonical ROI, return per hour, reconciliation (`src/lib/finance/`)
- **Verification** — Trust summaries and evidence (`src/lib/verification/`)
- **Timeline** — Unified activity platform with 55+ event types
- **Notifications** — Canonical notification center with state machine
- **Connectors** — Integration catalog and hub
- **Search & Saved Searches** — Discovery search with canonical saved search service
- **Projects & Funding** — Project planner and funding stack
- **Marketplace & Vault** — Deals and document storage
- **LootLord Copilot** — Grounded AI executive advisor (Campaign 4)
- **Business Wealth** — Contractor/construction opportunity OS (Campaign 5)
- **Field Operations** — Mobile PWA, offline queue, sync engine (Campaign 6)
- **Security** — Auth.js v5, ownership scoping, headers, rate limiting (Campaign 3)
- **UX & Performance** — Design system, accessibility, limits (Campaigns 1–2)

### RC0 Certification

- Full `docs/release/` audit suite
- GitHub Actions CI workflow
- `npm run validate:rc0` certification command
- Fixed `/ecc/reports/[type]` route
- README updated for V1 scope

### Known Issues

See `docs/release/KNOWN_LIMITATIONS.md`

### Migration Notes

```bash
npx prisma migrate deploy
npm run db:seed   # development only
```

### Upgrade Instructions

Fresh install:

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npm run db:seed
npm run build
npm run start
```

---

## Pre-1.0 Development History

Consolidated from Phases 2A–2G and Campaigns 1–7:

- Phase 2A: Notifications canonicalization
- Phase 2B: Ranking canonicalization
- Phase 2C: Financial truth
- Phase 2D: Verification truth
- Phase 2E: Search consolidation
- Phase 2F: Connectors
- Phase 2G: Timeline platform
- Campaign 1: UX polish
- Campaign 2: Performance
- Campaign 3: Security hardening
- Campaign 4: LootLord copilot
- Campaign 5: Business wealth
- Campaign 6: Mobile field operations
- Campaign 7: Operational validation framework
