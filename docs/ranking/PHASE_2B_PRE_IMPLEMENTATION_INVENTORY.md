# Phase 2B — Pre-Implementation Ranking Inventory

**Date:** July 11, 2026  
**Purpose:** Catalog competing ranking implementations before canonical consolidation.

---

## Summary

| Module | Competing Functions | Replacement |
|--------|---------------------|-------------|
| Discovery | `rankOpportunity`, `sortByRankScore`, feed loot/match sorts | `rankForUser` + `getOpportunityCandidates` |
| Discovery Service | `fetchAllOpportunities`, local relevance sort | `getOpportunityCandidates` + `rankForUser` |
| Command Center | `enrichWithIntelligence` default sort | `mergeRankingOntoItems` + `rankForUser` |
| ECC | `computePriorityScore`, `priorityScore.create` writes | `rankForUser` EXECUTIVE context |
| Radar | `prioritizeAlert` local formula | Adapter → `rankForUser` RADAR context |
| Intelligence | `sortByIntelligenceScore`, adaptive-only sort | `calculateAdaptiveBoost` as input; `rankForUser` DASHBOARD sort |
| Feed | lootScore/matchScore section sorts | Canonical rank map for RECOMMENDED/TRENDING |

**Preserved as distinct inputs (not final rank):** Loot Score (`src/lib/scoring/`), Profile Match (`src/lib/matching/`), VEE confidence (consumed, not reproduced).

---

## Detailed Inventory

| Module | Function | Inputs | Formula | Output | Consumer | Ownership Scope | Replacement |
|--------|----------|--------|---------|--------|----------|-----------------|-------------|
| Discovery | `rankOpportunity` | lootScore, matchScore, urgency, trust, intelligence | Weighted 0–100 composite | `RankedResult` | Feed explain, discovery tests | Adapter userId | `rankForUser` via adapter |
| Discovery | `sortByRankScore` | `totalRankScore` | Numeric descending | Sorted array | Discovery tests | N/A | Canonical sort order from `rankForUser` |
| Discovery Feed | `generateFeedSections` | lootScore, matchScore, dates | Section-specific filters + raw score sort | Feed sections | Discovery dashboard | Profile categories | Canonical `rankScoreById` map |
| Discovery Service | `discoverySearch` | Full table + filters | Local rank + paginate | Search results | `/discover` | `requireProfileScope` | `getOpportunityCandidates` + `rankForUser` |
| Discovery Service | `fetchAllOpportunities` | None | Load all rows | All opportunities | Dashboard, feeds | userId | **Removed** — `getOpportunityCandidates` |
| Command Center | `searchOpportunities` match sort | Profile match, intelligence | `enrichWithIntelligence` sort | Ordered list | `/watchlist`, pipeline views | userId filter | `mergeRankingOntoItems` COMMAND_CENTER |
| ECC | `computePriorityScore` | loot, deadline, value, fit, confidence | 7-factor executive formula | `PriorityResult` | ECC widgets, tests | Adapter | `rankForUser` EXECUTIVE |
| ECC Service | `computePriorityScores` | DB opportunities | Score + **persist** PriorityScore | Priority list | ECC home | Session user | `rankForUser`; **removed DB writes** |
| Radar | `prioritizeAlert` | severity, match, confidence, goals | Severity-weighted score | Alert priority | Radar service | Event context | `rankForUser` RADAR + severity boost |
| Radar | `rankAlerts` | priorityScore, severity | Severity then score | Sorted alerts | Radar UI | N/A | Retained for alert list tie-break |
| Intelligence | `calculateAdaptiveBoost` | prefs, outcomes, feedback | Learning signals | intelligenceScore | Enrichment input | User prefs | **Input factor** `userPreference` |
| Intelligence | `sortByIntelligenceScore` | intelligenceScore, match, loot | Multi-key sort | Sorted items | Tests only | N/A | Deprecated for user-facing sort |
| Intelligence | `enrichWithIntelligence` | Adaptive boost | Sort by intelligence | Enriched list | Command center (legacy) | Session | `rankForUser` DASHBOARD ordering |

---

## Competing Final Ranking Formulas (Removed or Adapted)

1. **Discovery `rankOpportunity`** — 8-factor local weights → adapter to `rankForUser`
2. **ECC `computePriorityScore`** — executive 7-factor formula → adapter to `rankForUser`
3. **Radar `prioritizeAlert`** — severity-first composite → adapter with `RADAR_SEVERITY_BOOST`
4. **Intelligence sort** — intelligenceScore-primary → `rankForUser` DASHBOARD
5. **Feed section sorts** — raw lootScore/matchScore → canonical rank map
6. **ECC `priorityScore.create` loop** — materialized duplicate rank → on-demand only

---

## Non-Ranking (Out of Scope)

| Item | Reason |
|------|--------|
| `getRecommendedAction` (scoring bands) | Loot Score action label, not user rank |
| `searchExecutive` (ECC corpus) | Executive search UI, not opportunity rank |
| Marketplace `sortListings` | Marketplace module, not opportunity rank |
| Notification `orderBy priority` | Phase 2A canonical notification priority |

---

## Post-Consolidation Canonical API

```ts
rankForUser({ userId, profileId, opportunities, options })
getRankedOpportunitiesForUser({ userId, profileId, context, filters, cursor, limit })
getOpportunityCandidates({ userId, profileId, context, filters, cursor, candidateLimit })
```

**Version:** `ranking-v1`  
**Location:** `src/lib/ranking/`
