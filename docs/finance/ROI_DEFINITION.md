# Canonical ROI Definition

**Version:** `financial-truth-v1`  
**Implementation:** `src/lib/finance/roi.ts` → `calculateCanonicalRoi()`

## Confirmed ROI

```
Confirmed ROI % = (Confirmed Net Benefit / Confirmed Investment) × 100
```

Where:

```
Confirmed Net Benefit =
  Confirmed Money Received
+ Confirmed Money Saved
- Confirmed Costs
- Confirmed Fees

Confirmed Investment =
  Confirmed Costs + Confirmed Fees
```

## Zero Investment

When `Confirmed Investment = 0`:

- If net benefit > 0: status `NO_CONFIRMED_INVESTMENT`, percent `null`
- If net benefit = 0: status `NO_CONFIRMED_BENEFIT`, percent `null`
- **Never** use a fake $1 denominator or emit infinity

## Estimated ROI

```
Estimated ROI % = (Estimated Net Potential / Estimated Investment) × 100
```

- Label must read **Estimated ROI**
- Excludes `CANCELED`, `EXPIRED`, `REVERSED`, `REJECTED`
- Does not invent approval probabilities
- Mixed confirmed costs with estimated benefit produces warnings

## Exclusions

| Excluded from benefit numerator | Reason |
|--------------------------------|--------|
| `LOAN_PROCEEDS` | Financing, not income |
| `LOAN_LIABILITY` | Obligation |
| `ASSET_VALUE` | Not cash |
| Estimated opportunity maxima | Pipeline only |

## Consumers

All modules must call `calculateCanonicalRoi()` or consume `FinancialSummary.confirmedRoiPercent` / `estimatedRoiPercent`. No independent ROI formulas in dashboard, ECC, or reports.
