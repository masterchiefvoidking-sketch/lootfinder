# Canonical Financial Truth — Architecture

**Version:** `financial-truth-v1`

## Flow

```
Typed source records (Income, Savings, Asset, Funding, Purchase, Outcome)
    ↓ project*() in events.ts
Canonical FinancialValue projections (minor units, explicit state)
    ↓ aggregateFinancialValues()
FinancialSummary (estimated vs confirmed separated)
    ↓ adapters
Wealth / ECC / Reports / Projects
```

## APIs

- `getFinancialSummaryForUser(userId)`
- `getFinancialSummaryForProfile(userId, profileId)`
- `getFinancialSummaryForProject(userId, projectId)`
- `calculateCanonicalRoi(values, label)`
- `calculateReturnPerHour(values, hours, label)`
- `reconcileFinancialRecords(values)`
- `explainFinancialMetric(metric, values)`

## Money

Integer minor units (cents) via `dollarsToMinor` / `minorToDollars`. Default currency `USD`. No cross-currency combination without warning.

## Loan / Asset Rules

- Loan proceeds: `LOAN_PROCEEDS` + `LOAN_LIABILITY`, not earned benefit
- Asset market value: `ASSET_VALUE`, not cash received
- Marketplace asking vs market: estimated until Purchase confirms

## Verification

```bash
npm run verify:financial-truth
```
