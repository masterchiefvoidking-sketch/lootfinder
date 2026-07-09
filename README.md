# LootFinder

Personal opportunity-finding system that discovers legal, low-effort value across the internet.

## Core Loop

**Find loot → score loot → explain loot → save loot → act on loot.**

## Stack

- Next.js App Router + TypeScript
- Prisma ORM (SQLite dev, Postgres-ready schema)
- shadcn/ui + Tailwind CSS
- Zod validation
- Vitest for scoring & risk engine tests

## Getting Started

```bash
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm test` | Run scoring & risk tests |
| `npm run db:seed` | Load demo opportunities |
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
- **User Profile** — Match opportunities to your situation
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

## Architecture

```
src/lib/scoring/   — Loot score engine (pure functions)
src/lib/risk/      — Risk flag detector (pure functions)
src/lib/services/  — DB operations + orchestration
prisma/schema.prisma — Full data model
```

## Postgres Migration

Change `provider` in `prisma/schema.prisma` to `postgresql`, update `DATABASE_URL`, and use `@prisma/adapter-pg` in `src/lib/prisma.ts`.
