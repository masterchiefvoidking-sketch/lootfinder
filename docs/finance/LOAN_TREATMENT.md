# Loan Treatment

**Version:** `financial-truth-v1`

## Projection

`projectFundingSource()` in `src/lib/finance/events.ts` emits two values for loan types (`LOW_INTEREST_LOAN`, `TRADITIONAL_FINANCING`, `FORGIVABLE_LOAN`):

| Projection | `valueType` | Flags |
|------------|-------------|-------|
| Proceeds | `LOAN_PROCEEDS` | `countsAsBenefit: false`, financing secured |
| Principal | `LOAN_LIABILITY` | `countsAsLiability: true` |

## Reporting

| Metric | Includes loans? |
|--------|-----------------|
| `confirmedMoneyReceived` | No (loan proceeds excluded) |
| `financingSecured` | Yes (proceeds) |
| `principalLiability` | Yes |
| Confirmed ROI numerator | No |
| Confirmed net benefit | No loan principal |

## Funding Stack

`calculateGapAnalysis()` in `src/lib/funding/gap-analysis.ts` already separates:

- `confirmedFunding` — `valueStatus === CONFIRMED`
- `potentialFunding` — all other statuses
- `estimatedCashNeeded` — budget minus confirmed only

Loan monthly payment estimates are labeled `projection`, not confirmed cost.

## Reconciliation

`reconcileFinancialRecords()` flags `LOAN_AS_EARNED` if loan proceeds incorrectly have `countsAsBenefit: true`.
