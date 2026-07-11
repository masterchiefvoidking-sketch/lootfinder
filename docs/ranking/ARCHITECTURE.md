# Canonical User Ranking — Architecture

**Version:** `ranking-v1`  
**Phase:** 2B  
**Status:** Canonical engine for all user-facing opportunity prioritization.

---

## Purpose

One authoritative, explainable, user-scoped ranking engine replaces fragmented formulas across Discovery, Dashboard, Command Center, ECC, Radar, and Search.

## Core API

```ts
// Rank a bounded candidate set (in-memory)
rankForUser({ userId, profileId, opportunities, options })

// DB-backed paginated ranking
getRankedOpportunitiesForUser({ userId, profileId, context, filters, cursor, limit })

// Shared candidate query (scope, filters, pagination)
getOpportunityCandidates({ userId, profileId, context, filters, cursor, candidateLimit })
```

## Module Layout

| File | Responsibility |
|------|----------------|
| `types.ts` | `UserRankingResult`, contexts, bands, inputs |
| `config.ts` | Versioned context weights |
| `normalize.ts` | Score normalizers (0–100, trust, freshness, query) |
| `urgency.ts` | Canonical deadline urgency |
| `suppression.ts` | Pre-rank suppression rules |
| `factors.ts` | Factor computation + weighted score |
| `explain.ts` | Bands, reasons, primary explanation |
| `engine.ts` | `rankForUser`, tie-breaking |
| `query.ts` | Candidate query + pagination |
| `version.ts` | `RANKING_VERSION` |

## Distinct Concepts (Not Collapsed)

| Concept | Source | Role in Rank |
|---------|--------|--------------|
| Loot Score | Scoring Engine | `lootQuality` factor |
| Profile Match | Matching Engine | `profileMatch` factor |
| Verification Confidence | VEE / analyses | `verificationConfidence` factor |
| Urgency | `urgency.ts` | `urgency` factor |
| Project Relevance | Project links | `projectRelevance` factor |
| User Preference | Intelligence adaptive boost | `userPreference` factor |
| Query Relevance | Search (SEARCH context) | `queryRelevance` factor |

**Final user rank** = weighted combination of normalized factors + adjustments, per context.

## Persistence Decision

**Calculate on demand** for v1:

- No new ranking table
- Removed ECC `priorityScore.create` on every compute
- Candidate sets bounded (default 250, max 500)
- Rank in application code after DB filter
- Explainability returned with each result

## Security

- `assertProfileOwned(userId, profileId)` at query entry points
- All candidate queries scoped by `userId`
- Ranking explanations exclude cross-user data

## Notification / Radar Boundary

- Radar change **severity** remains a Radar concern
- Ranking consumes severity as boost/penalty input (`RADAR_SEVERITY_BOOST`)
- Ranking does **not** create notifications
- Notification priority (Phase 2A) is separate from opportunity rank

## Adapters (Temporary)

| Adapter | Calls | Context |
|---------|-------|---------|
| `discovery/ranking.rankOpportunity` | `rankForUser` | DISCOVERY / SEARCH |
| `ecc/priority.computePriorityScore` | `rankForUser` | EXECUTIVE |
| `radar/prioritizer.prioritizeAlert` | `rankForUser` | RADAR |

Adapters preserve legacy return types for gradual UI migration.

## Verification

```bash
npm run verify:ranking
```

Detects deprecated patterns, weight errors, and modules missing canonical usage.
