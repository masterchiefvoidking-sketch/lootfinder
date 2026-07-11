# LootFinder

Personal opportunity-finding system that discovers legal, low-effort value across the internet.

## Core Loop

**Find loot → score loot → explain loot → save loot → act on loot.**

## Loot Score

Every opportunity gets a **0–100 score** answering: *"Is this actually worth my time?"*

| Band | Score | Label |
|------|-------|-------|
| Legendary | 90–100 | Legendary Loot |
| Strong | 75–89 | Strong Loot |
| Maybe | 60–74 | Maybe Worth It |
| Low | 40–59 | Low Priority |
| Skip | 0–39 | Skip / Bad Loot |

12 scoring dimensions plus risk penalties. Each score shows band, main reasons, risk warnings, missing info, improvements, and recommended action (Act Now / Save / Ignore).

## Stack

- Next.js App Router + TypeScript
- Prisma ORM (SQLite dev, Postgres-ready schema)
- shadcn/ui + Tailwind CSS
- Zod validation
- Vitest for scoring & risk engine tests

## Getting Started

```bash
npm install
cp .env.example .env   # set AUTH_SECRET (openssl rand -hex 32)
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you will be redirected to sign-in.

### Development sign-in

| Field | Value |
|-------|-------|
| Email | `dev@lootfinder.local` |
| Password | `devpassword` (or `SEED_USER_PASSWORD` from `.env`) |

Demo data is assigned to the seed user (`seed-dev-user-001`). Seeding is **explicit** via `npm run db:seed` — pages do not seed on load.

## Authentication (Phase 1)

LootFinder requires authentication for all application routes except `/sign-in` and Auth.js API routes.

- **Stack:** Auth.js v5 (Credentials + JWT)
- **Docs:** `docs/security/AUTH_ARCHITECTURE.md`
- **Env:** `AUTH_SECRET`, `SEED_USER_PASSWORD` (see `.env.example`)

## V1 Release Candidate (RC0)

LootFinder V1 is feature-complete. See `docs/release/` for certification audits and `CHANGELOG.md` for release notes.

### Key routes (beyond MVP)

| Route | Purpose |
|-------|---------|
| `/copilot` | LootLord AI executive advisor |
| `/field` | Mobile field operations (offline, sync, capture) |
| `/business` | Contractor / construction wealth OS |
| `/timeline` | Unified activity timeline |
| `/notifications` | Canonical notification center |
| `/verification` | Trust & verification summaries |
| `/wealth` | Financial truth dashboard |
| `/integrations` | Connector hub |
| `/marketplace` | Deals marketplace |

Full inventory: `docs/release/V1_FEATURE_MANIFEST.md`

### Certification

```bash
npm run validate:rc0
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm test` | Run unit tests |
| `npm run test:integration` | Security / cross-user isolation tests |
| `npm run verify:ranking` | Canonical ranking consolidation checks |
| `npm run verify:financial-truth` | Canonical financial truth checks |
| `npm run verify:verification-truth` | Canonical verification trust checks |
| `npm run verify:notifications` | Canonical notification migration checks |
| `npm run verify:saved-searches` | Canonical saved-search consolidation checks |
| `npm run verify:connectors` | Canonical connector registry checks |
| `npm run verify:timeline` | Canonical timeline & activity platform checks |
| `npm run verify:accessibility` | WCAG baseline and landmark checks |
| `npm run verify:ux` | UX component and empty-state consistency |
| `npm run verify:performance` | Performance limits and critical path checks |
| `npm run benchmark` | Stress benchmark (small scale, CI) |
| `npm run benchmark:baseline` | Dev tooling and query baseline |
| `npm run profile:queries` | Query profiling report |
| `npm run verify:grounding` | Copilot grounding rules |
| `npm run verify:business` | Business wealth platform |
| `npm run verify:mobile` | Mobile field operations |
| `npm run verify:offline` | Offline queue |
| `npm run verify:sync` | Sync engine |
| `npm run verify:workflow` | Workflow / pipeline wiring |
| `npm run verify:documentation` | Release documentation |
| `npm run verify:operations` | Campaign 7 ops framework |
| `npm run verify:all` | Chain all verify scripts |
| `npm run verify:release-readiness` | Technical release gate |
| `npm run validate:rc0` | Full RC0 certification matrix |
| `npm run validate:campaign-7` | Alias — use `validate:rc0` |
| `npm run health:repository` | Generate repository health report |
| `npm run db:seed` | Load demo data for seed user |
| `npm run db:reset` | Reset DB and re-seed |

## MVP Features

- **Dashboard** — Opportunity feed with loot scores
- **Source Engine** — Legal intake: manual add, URL capture, CSV, newsletter paste, saved searches
- **Import Review Queue** — Imported loot reviewed before dashboard publish
- **Connector Registry** — Defined connectors; scraping blocked by default
- **Deduplication** — URL, title, and similarity matching
- **Manual Add** — Create and score opportunities (direct) or via review queue
- **Loot Score** — 0–100 weighted scoring with full breakdown
- **Risk Flags** — Scam & burden detection with explanations
- **Saved Loot Pipeline** — Track status from New → Won/Lost/Scam
- **User Profile** — Multi-profile matching with fit labels and explanations
- **Alerts** — High-score and deadline notifications
- **Audit Layer** — Score assumptions, missing data, and risk explanations

## Source Engine

Legal intake methods (no scraping):

| Method | Route | Description |
|--------|-------|-------------|
| Manual Add | `/sources/manual` | Paste opportunity details → review queue |
| URL Capture | `/sources/url` | Save URL, add summary later |
| CSV Import | `/sources/csv` | Bulk import from official CSV exports |
| Newsletter Paste | `/sources/newsletter` | Extract drafts from pasted email text |
| Saved Searches | `/sources/saved-searches` | Track URLs to check manually |
| JSON Import | `/sources/json` | Structured bulk import → review queue |
| Review Queue | `/sources/review` | Approve, reject, or flag duplicates/scams |
| Connectors | `/sources/connectors` | Registry of allowed collection methods |

Import flow: **Imported → Needs Review → Approved** (then scored and published to dashboard).

## Command Center

CRM-style operational hub with sidebar navigation, pipeline kanban, calendar, reports, and full opportunity workspaces.

### Routes

| Route | Purpose |
|-------|---------|
| `/` | Dashboard with 10 stat widgets, search, filters |
| `/pipeline` | Drag-and-drop kanban pipeline |
| `/watchlist` | Reviewed & interested opportunities |
| `/saved` | Active pipeline opportunities |
| `/applications` | Applying & waiting |
| `/missions` | Researching & applying |
| `/won` | Won loot |
| `/archived` | Archived opportunities |
| `/calendar` | Deadlines & reminders |
| `/reports` | Performance analytics |

### Pipeline Stages

New → Reviewed → Interested → Researching → Applying → Waiting → Won / Lost / Archived

Every stage change creates a timestamped timeline event.

### Opportunity Workspace

Each opportunity detail page includes: mission checklist, notes, attachments, reminders, timeline, related opportunities, and full score/match breakdown.

## Profile Matching

LootFinder ranks opportunities against your **active profile** using 10 match dimensions:

| Dimension | What it checks |
|-----------|----------------|
| Location | Local radius vs opportunity geography |
| Industry | Business type and industry alignment |
| Business Stage | Startup, growing, established fit |
| Eligibility | Grant tags vs eligibility text |
| Need | Equipment, vehicle, property, home improvement needs |
| Effort | Preferred vs max effort tolerance |
| Category | Preferred and excluded categories |
| Risk Tolerance | Loan comfort vs opportunity risk |
| Contract Tolerance | Paperwork and contract burden limits |
| Value Threshold | Minimum estimated value |

**Match labels:** Perfect Fit (90+), Strong Fit (75+), Possible Fit (60+), Weak Fit (40+), Not a Fit.

**Saved profiles:** Personal, Construction Business, Property/Real Estate, Family/Home, Future Company.

Dashboard sorts by profile match first, then loot score. Each card shows why it matches and what may not fit.

## AI Opportunity Analyst

Evidence-based analysis (`src/lib/analyst/`) — helps users understand whether to pursue an opportunity without fabricating facts.

- **Executive summary:** type, value, time, confidence, recommendation, next action
- **Explainability:** positive/negative signals, unknowns, eligibility assumptions, risk factors
- **Category analyzers:** grant, loan, deal, rebate, auction, contract review
- **Recommendations:** Apply Now, Research Further, Wait, Monitor, Compare Alternatives, Skip
- **Comparison:** `/compare?ids=id1,id2` — side-by-side tradeoffs
- **Analysis history:** stored in `OpportunityAnalysis` with score deltas

## Architecture

```
src/lib/auth/      — Session, ownership, audit, scoping (Phase 1)
src/lib/scoring/   — Loot score engine (bands, penalties, ease, audit)
src/lib/matching/  — Profile match engine (dimensions, labels, explanations)
src/lib/analyst/   — AI opportunity analyst (confidence, category analyzers, comparison)
src/lib/risk/      — Risk flag detector (pure functions)
src/lib/sources/   — CSV parser, newsletter extractor, dedup, validation, connectors
src/lib/services/  — DB operations + orchestration
prisma/schema.prisma — Full data model
docs/security/     — Phase 1 auth, authorization, ownership, action audit
```

## Security (Phase 1)

See `docs/security/PHASE_1_SECURITY_REPORT.md` and `docs/security/PHASE_1_5_SECURITY_REPORT.md`.

### Auth setup

```bash
cp .env.example .env   # set AUTH_SECRET
npx prisma migrate dev
npm run db:seed
```

Sign in: `dev@lootfinder.local` / `devpassword`

### Security tests

```bash
npm run test:integration   # cross-user isolation + audit
npm run test:e2e           # browser anonymous/cross-user routes
```

Known limitations: JWT sessions without revocation, metadata-only vault in some paths, in-memory rate limiting. See `docs/release/KNOWN_LIMITATIONS.md`. `IntelligenceGoal` is scoped per-user (Campaign 3).

## Postgres Migration

Change `provider` in `prisma/schema.prisma` to `postgresql`, update `DATABASE_URL`, and use `@prisma/adapter-pg` in `src/lib/prisma.ts`.
