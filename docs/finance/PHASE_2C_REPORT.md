# Phase 2C Report — Canonical ROI & Financial Truth Engine

**Branch:** `cursor/phase-2c-canonical-financial-truth-2f90`  
**Version:** `financial-truth-v1`

## Summary

Phase 2C consolidates fragmented financial calculations into one authoritative server-side engine at `src/lib/finance/`. Wealth Dashboard, Executive Command Center, and Reports now consume canonical summaries. Estimated and confirmed values are separated. ROI and return-per-hour have single definitions.

## Canonical Architecture

```
Typed source records (Income, Savings, Asset, Funding, Purchase, Outcome, Opportunity)
    ↓ project*() in events.ts
FinancialValue projections (minor units, explicit state)
    ↓ aggregateFinancialValues()
FinancialSummary
    ↓ adapters (wealth, ecc, reports)
Dashboards / Reports
```

## Canonical API

| Function | Purpose |
|----------|---------|
| `getFinancialSummaryForUser(userId)` | User-wide summary |
| `getFinancialSummaryForProfile(userId, profileId)` | Profile-scoped summary |
| `getFinancialSummaryForProject(userId, projectId)` | Project-scoped summary |
| `calculateCanonicalRoi(values, label)` | Confirmed or estimated ROI |
| `calculateReturnPerHour(values, hours, label)` | Return per hour |
| `aggregateFinancialValues(values, hours)` | Full summary |
| `reconcileFinancialRecords(values)` | Duplicate / policy violations |
| `explainFinancialMetric(metric, values)` | Provenance drill-down |
| `loadFinancialValues(input)` | Scoped value loader |

## Financial States

`DISCOVERED`, `ESTIMATED`, `EXPECTED`, `APPLIED`, `APPROVED`, `AWARDED`, `RECEIVABLE`, `RECEIVED`, `SAVED`, `CONFIRMED`, `REVERSED`, `CANCELED`, `EXPIRED`, `REJECTED`, `UNCLASSIFIED_LEGACY`

See `docs/finance/FINANCIAL_STATE_MODEL.md`.

## Financial Value Types

Full catalog in `docs/finance/VALUE_TYPE_CATALOG.md`. Key rules: loans ≠ earned income, assets ≠ cash, tax credits ≠ received.

## Money Representation

Integer minor units (`bigint` cents) via `dollarsToMinor()` / `minorToDollars()`. Legacy DB columns remain `Float` dollars; conversion at projection boundary.

## Currency Policy

Default `USD`. Mixed currencies produce warnings; no cross-currency combination without conversion policy.

## ROI Formula

Confirmed: `(confirmedNetBenefit / confirmedInvestment) × 100`. Zero investment → `null` with explicit status. See `docs/finance/ROI_DEFINITION.md`.

## Return Per Hour

`confirmedNetBenefit / hoursInvested`. Zero hours → `null`. See `docs/finance/RETURN_PER_HOUR.md`.

## Domain Treatments

| Domain | Treatment |
|--------|-----------|
| Loans | `LOAN_PROCEEDS` + `LOAN_LIABILITY`; excluded from earned benefit |
| Grants | ESTIMATED → AWARDED → RECEIVED → CONFIRMED pipeline |
| Rebates | Only paid/credited = confirmed |
| Marketplace | Listing estimates vs Purchase confirmed |
| Assets | `ASSET_VALUE` separate from cash received |

## Modules Converted

| Module | Change |
|--------|--------|
| Wealth Dashboard | `getROIMetrics()` → canonical summary |
| Executive Command Center | `getFinancialSnapshot()` → canonical summary |
| Reports | `moneyWon` = confirmed received, not estimatedValue sum |
| `wealth/roi.ts` | Adapter over canonical engine |
| `ecc/financial.ts` | `buildFinancialSnapshotFromSummary()` |

## Partially Aligned (Documented Debt)

| Module | Status |
|--------|--------|
| Source Intelligence | `averageRoiEstimate` remains source-level heuristic |
| Funding Stack | `calculateGapAnalysis()` already splits confirmed/potential |
| Project Planner | Uses local `estimatedROI` field; indirect via funding |
| Marketplace deal-rating | `calculateSavingsPercent()` for listing display only |
| Discovery comparison | Local `roiEstimate` for side-by-side UI |

## Duplicate Formulas Removed

- ECC float `moneySaved + moneyEarned` totalReturn
- Reports `moneyWon` from opportunity `estimatedValue`
- Wealth independent ROI aggregation (now adapter)

## Legacy Models Retained

| Model | Why |
|-------|-----|
| `FinancialEvent` | Write-side audit shadow; not authoritative for reads |
| Float dollar columns | No destructive schema migration in 2C |
| `Opportunity.estimatedValue` | Pipeline input; projected as ESTIMATED |

## Records Migrated

No bulk DB migration. Read-time projection maps legacy `ValueStatus` to canonical states. Unknown → `UNCLASSIFIED_LEGACY`.

## Reconciliation

`reconcileFinancialRecords()` + `npm run verify:financial-truth` static checks.

## Provenance

`explainFinancialMetric()` and `primaryFinancialExplanation()` in `explain.ts`.

## Ownership Enforcement

All `getFinancialSummaryFor*` and `loadFinancialValues` require `userId`. Profile/project paths call `assertProfileOwned` / `assertProjectOwned`. Tests in `src/lib/security/finance.test.ts`.

## Audit Events

Existing `income.confirm` retained. State transition policy documented in `SENSITIVE_OPERATION_MATRIX.md`.

## Indexes Added

None in Phase 2C. Recommendations documented in `PERFORMANCE_REPORT.md`.

## Tests Added

| Suite | Count |
|-------|-------|
| Unit (`finance.test.ts`) | 14 + 100k perf |
| Integration (`security/finance.test.ts`) | 4 ownership |
| E2E (`e2e/finance.spec.ts`) | 3 smoke |

## Validation Results

| Check | Result |
|-------|--------|
| `npx prisma generate` | ✓ |
| `npm run typecheck` | ✓ |
| `npm run lint` | ✓ |
| `npm test` | 518 passed |
| `npm run test:integration` | 33 passed |
| `npm run test:e2e` | 18 passed |
| `npm run build` | ✓ |
| `npm run verify:financial-truth` | ✓ |
| `npm run verify:ranking` | ✓ |
| `npm run verify:notifications` | ✓ |

## Performance

100,000-record in-memory aggregation < 5s threshold. See `docs/finance/PERFORMANCE_REPORT.md`.

## Remaining Financial Debt

- Full UI label pass on all widgets
- DB minor-unit column migration
- Source Intelligence canonical ROI adapter
- Marketplace service canonical projection consumer
- DB-level aggregation for large tenants
- FinancialEvent authority decision (Phase 2G timeline unification)

## Phase 2D Readiness

**PHASE 2D READY**

Verification ownership consolidation (VEE) can proceed. Ranking engine already consumes typed financial fields where integrated; no ranking weight changes required.
