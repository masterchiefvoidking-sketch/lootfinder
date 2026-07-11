# Phase 2C Migration Report

**Version:** `financial-truth-v1`  
**Date:** July 2026

## Approach

Phase 2C introduced a **read-side canonical projection layer** without destructive schema migration. Legacy float-dollar columns remain; conversion happens at projection boundaries via `dollarsToMinor()`.

## Authority Decisions

| Model | Authority | Canonical Role |
|-------|-----------|----------------|
| `IncomeRecord` | Authoritative for received income | Projected via `projectIncomeRecord()` |
| `SavingsRecord` | Authoritative for savings | Projected via `projectSavingsRecord()` |
| `AssetRecord` | Authoritative for assets | Projected via `projectAssetRecord()` |
| `FundingSource` | Authoritative for project funding | Projected via `projectFundingSource()` |
| `Purchase` | Authoritative for marketplace confirmed | Projected in events |
| `OpportunityOutcome` | Authoritative for outcomes | Projected via `projectOutcomeValue()` |
| `Opportunity.estimatedValue` | Pipeline estimate only | `projectOpportunityEstimate()` |
| `FinancialEvent` | Write-side audit shadow | **Not** authoritative for aggregates |

## State Migration

| Legacy | Canonical |
|--------|-----------|
| `ValueStatus.CONFIRMED` | `RECEIVED` / `SAVED` / `CONFIRMED` by type |
| `ValueStatus.ESTIMATED` | `ESTIMATED` |
| `ValueStatus.EXPECTED` | `EXPECTED` |
| Unknown | `UNCLASSIFIED_LEGACY` + warning |

No records were bulk-reclassified in the database. Projection applies at read time.

## Duplicate Formula Removal

| Removed / Deprecated | Replacement |
|---------------------|-------------|
| Wealth local ROI sum | `getFinancialSummaryForProfile()` |
| ECC `buildFinancialSnapshot()` float math | `buildFinancialSnapshotFromSummary()` |
| Reports `moneyWon` from `estimatedValue` | `confirmedMoneyReceived` |
| `calculateROI()` in wealth/roi.ts | Adapter over canonical engine |

## Not Migrated

- DB columns still `Float` dollars (minor-unit storage deferred)
- `FinancialEvent` table retained as audit shadow
- Source Intelligence `averageRoiEstimate` — source-level heuristic, not user ROI

## Validation

Before/after aggregate checks covered in `src/lib/finance/finance.test.ts` and `src/lib/wealth/wealth.test.ts`.
