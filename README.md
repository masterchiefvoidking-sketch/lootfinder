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
- **Manual Add** — Create and score opportunities
- **JSON Import** — Bulk import opportunities
- **Loot Score** — 0–100 weighted scoring with full breakdown
- **Risk Flags** — Scam & burden detection with explanations
- **Saved Loot Pipeline** — Track status from New → Won/Lost/Scam
- **User Profile** — Match opportunities to your situation
- **Alerts** — High-score and deadline notifications
- **Audit Layer** — Score assumptions, missing data, and risk explanations

## Architecture

```
src/lib/scoring/   — Loot score engine (pure functions)
src/lib/risk/      — Risk flag detector (pure functions)
src/lib/services/  — DB operations + orchestration
prisma/schema.prisma — Full data model
```

## Postgres Migration

Change `provider` in `prisma/schema.prisma` to `postgresql`, update `DATABASE_URL`, and use `@prisma/adapter-pg` in `src/lib/prisma.ts`.
