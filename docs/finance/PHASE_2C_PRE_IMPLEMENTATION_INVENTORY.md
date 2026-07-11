# Phase 2C — Pre-Implementation Financial Inventory

**Date:** July 11, 2026

## Competing Formulas Found

| Module | Function | Inputs | Formula | Financial State | Consumer | Duplicate Of | Replacement |
|--------|----------|--------|---------|-----------------|----------|--------------|-------------|
| Wealth | `calculateROI` | income, savings, invested, hours | Combined earned+saved ROI; zero-investment → 100% | Mixed | Dashboard | ECC, Reports | `aggregateFinancialValues` |
| Wealth | `calculateReturnPerHour` | confirmedValue, hours | value/hours | Confirmed | Dashboard | ECC | `calculateReturnPerHour` (finance) |
| ECC | `buildFinancialSnapshot` | moneySaved+moneyEarned+confirmed | totalReturn sum; ROI = return/funding | Ambiguous | ECC home | Wealth | `buildFinancialSnapshotFromSummary` |
| ECC | `getFinancialSnapshot` | wealth metrics + grant aggregate | Confirmed = earned+saved confirmed | Mixed | ECC widgets | Wealth service | `getFinancialSummaryForProfile` |
| Reports | `generateReports` | won × estimatedValue | moneyWon = sum estimatedValue | **Estimated as won** | /reports | Wealth | `getFinancialSummaryForUser` |
| Source Intel | `calculateSourceMetrics` | avgValue / timePerOpp | averageRoiEstimate | Estimated | Source rankings | Reports time ROI | Documented as non-canonical estimate |
| Marketplace | `calculateSavingsPercent` | asking vs market | (market-ask)/market | Estimated | Deal rating | — | `projectMarketplaceEstimate` |
| Funding | `calculateGapAnalysis` | sources by valueStatus | confirmed vs potential split | Correct split | Projects | — | Retained (aligned) |
| Discovery | comparison ROI | estimatedValue/time | value/time | Estimated | Compare view | Reports | Uses opportunity estimate only |

## Ambiguous Labels Removed/Clarified

| Old | New |
|-----|-----|
| moneyWon (estimatedValue) | moneyWon (confirmed received) + moneyWonEstimatedPipeline |
| Value Captured | Outcome value with state |
| Financial Impact (ECC) | Confirmed net benefit + estimated pipeline |
| Total earned | Confirmed money received + confirmed money saved (separate) |

## FinancialEvent Decision

`FinancialEvent` remains a **write-side audit shadow** created on income/savings mutations. Canonical aggregation reads **typed records** (IncomeRecord, SavingsRecord, AssetRecord, FundingSource, Purchase, OpportunityOutcome).

## Canonical API

`src/lib/finance/` — version `financial-truth-v1`
