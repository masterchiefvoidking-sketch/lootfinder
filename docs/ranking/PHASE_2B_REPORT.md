# Phase 2B — Canonical User Ranking Engine Report

**Date:** July 11, 2026  
**Version:** `ranking-v1`  
**Branch:** `cursor/phase-2b-canonical-ranking-2f90`

---

## Delivered

### Canonical Engine (`src/lib/ranking/`)

- `rankForUser()` — deterministic user-scoped ranking
- `getRankedOpportunitiesForUser()` — paginated DB-backed API
- `getOpportunityCandidates()` — shared candidate query layer
- Versioned weights, suppression, urgency, explainability

### Modules Converted

| Module | Change |
|--------|--------|
| Discovery (`discovery.ts`) | Bounded candidates + `rankForUser` |
| Discovery Feed (`feed.ts`) | RECOMMENDED/TRENDING use rank map |
| Command Center | Default match sort via canonical rank |
| ECC (`ecc.ts`) | Priority via engine; removed `priorityScore.create` |
| Intelligence | `enrichWithIntelligence` sorts via DASHBOARD context |
| Radar | `prioritizeAlert` adapter |
| Search | SEARCH context with query relevance |

### Legacy Removed / Adapted

| Removed | Replacement |
|---------|-------------|
| `fetchAllOpportunities` in discovery | `getOpportunityCandidates` |
| ECC `priorityScore.create` loop | On-demand rank |
| Competing final formulas | Adapters → `rankForUser` |

### Adapters Retained

| Adapter | Why |
|---------|-----|
| `discovery/ranking.rankOpportunity` | Legacy `RankedResult` type for cards/tests |
| `ecc/priority.computePriorityScore` | ECC widget `PriorityResult` shape |
| `radar/prioritizer.prioritizeAlert` | Radar `AlertPriorityResult` shape |

### Tests

- Unit + scenario tests: `src/lib/ranking/ranking.test.ts`
- 10k performance test: same file
- Integration ownership: `src/lib/security/ranking.test.ts`
- E2E smoke: `e2e/ranking.spec.ts`
- Verification: `npm run verify:ranking`

### Documentation

- `docs/ranking/PHASE_2B_PRE_IMPLEMENTATION_INVENTORY.md`
- `docs/ranking/ARCHITECTURE.md`
- `docs/ranking/FACTOR_CATALOG.md`
- `docs/ranking/CONTEXT_WEIGHTS.md`
- `docs/ranking/SUPPRESSION_RULES.md`
- `docs/ranking/EXPLAINABILITY.md`
- `docs/ranking/PERFORMANCE_REPORT.md`

### UI

- `DiscoveryResultCard` — priority band badge, primary reason, Loot Score

---

## Remaining Debt

| Item | Notes |
|------|-------|
| `sortByIntelligenceScore` | Retained for unit tests; not user-facing |
| `rankAlerts` severity sort | Alert list ordering; uses canonical priorityScore input |
| Pipeline board full load | Out of Phase 2B scope |
| Ranking snapshot/cache | Not needed at current scale |
| Expanded E2E cross-surface consistency | Basic smoke only |

---

## Phase 2C Readiness

**PHASE 2C READY** — Ranking consolidation complete. ROI consolidation (Phase 2C) may proceed.
