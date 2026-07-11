# Financial Reconciliation

**Version:** `financial-truth-v1`  
**Implementation:** `src/lib/finance/reconciliation.ts` → `reconcileFinancialRecords()`

## Verification Command

```bash
npm run verify:financial-truth
```

Static checks:

- Converted modules import canonical APIs
- No rogue `calculateROI` / `getFinancialImpact` in services
- Deprecated formula patterns removed

## Runtime Reconciliation

`reconcileFinancialRecords(values)` detects:

| Code | Condition |
|------|-----------|
| `DUPLICATE_SOURCE` | Same sourceType + sourceId twice |
| `LOAN_AS_EARNED` | Loan proceeds with `countsAsBenefit` |
| `ASSET_AS_CASH` | Asset value counted as received |
| `TERMINAL_INCLUDED` | Canceled/expired still in active set |
| `RECEIVED_EXCEEDS_AWARDED` | Received > awarded for same flow |
| `MISSING_CURRENCY` | Empty currency field |
| `MIXED_CURRENCY` | Multiple currencies without policy |

## Migration Policy

- Unknown legacy values → `ESTIMATED` or `UNCLASSIFIED_LEGACY`
- Never backfill as `CONFIRMED` without evidence
- Preserve timestamps and prior states in source records

## Orphan Detection

Future: financial source deleted but derived `FinancialEvent` active — documented as remaining debt; `FinancialEvent` is write-side audit shadow only.
