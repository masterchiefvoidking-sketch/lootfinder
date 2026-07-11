# Return Per Hour

**Version:** `financial-truth-v1`  
**Implementation:** `src/lib/finance/return-per-hour.ts` → `calculateReturnPerHour()`

## Confirmed Return Per Hour

```
Confirmed Return/Hour = Confirmed Net Benefit / Confirmed Hours Invested
```

- Result stored as `amountMinorPerHour` (integer minor units)
- If `hours = 0`: status `NO_HOURS_RECORDED`, return `null`
- Negative results are allowed and displayed honestly
- Never assume or invent hours

## Estimated Return Per Hour

Uses estimated net potential over recorded hours with label `estimated`. Must not be labeled as confirmed.

## Legacy Adapter

`src/lib/wealth/roi.ts` exports a deprecated `calculateReturnPerHour(confirmedValue, hours)` that delegates to dollar-based math for backward compatibility. New code must use the canonical engine.

## Display Labels

- **Confirmed Return per Hour** — evidence-backed benefit only
- **Estimated Return per Hour** — pipeline values only
