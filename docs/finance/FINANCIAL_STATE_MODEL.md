# Financial State Model

**Version:** `financial-truth-v1`

## Required States

| State | Meaning |
|-------|---------|
| `DISCOVERED` | Value identified but not yet quantified |
| `ESTIMATED` | Quantified estimate without confirmation |
| `EXPECTED` | User or system expects value based on eligibility |
| `APPLIED` | Application or claim submitted |
| `APPROVED` | Approved but not yet payable |
| `AWARDED` | Award granted; may not be received |
| `RECEIVABLE` | Payable but not yet received |
| `RECEIVED` | Cash or credit received |
| `SAVED` | Confirmed savings from purchase or redemption |
| `CONFIRMED` | Evidence-backed or user-confirmed final value |
| `REVERSED` | Previously confirmed value reversed |
| `CANCELED` | Value will not materialize |
| `EXPIRED` | Opportunity or claim expired |
| `REJECTED` | Application or claim denied |
| `UNCLASSIFIED_LEGACY` | Legacy record without explicit state |

## Confirmed vs Estimated

**Confirmed states:** `CONFIRMED`, `RECEIVED`, `SAVED`

**Estimated / pipeline states:** `DISCOVERED`, `ESTIMATED`, `EXPECTED`, `APPLIED`, `APPROVED`, `AWARDED`, `RECEIVABLE`, `UNCLASSIFIED_LEGACY`

**Excluded from active totals:** `CANCELED`, `EXPIRED`, `REVERSED`, `REJECTED`

## Valid Transitions

```
ESTIMATED → EXPECTED | CONFIRMED | CANCELED | EXPIRED
EXPECTED → APPLIED | CONFIRMED | CANCELED | EXPIRED
APPLIED → APPROVED | REJECTED | CANCELED
APPROVED → AWARDED | RECEIVABLE | CANCELED
AWARDED → RECEIVABLE | RECEIVED | CANCELED
RECEIVABLE → RECEIVED | CANCELED | EXPIRED
RECEIVED → CONFIRMED | REVERSED
SAVED → CONFIRMED | REVERSED
CONFIRMED → REVERSED
```

Enforced via `canTransition()` / `assertTransition()` in `src/lib/finance/states.ts`.

## Legacy Mapping

| Legacy `ValueStatus` | Canonical State |
|---------------------|-----------------|
| `CONFIRMED` | `CONFIRMED` / `RECEIVED` / `SAVED` (by record type) |
| `EXPECTED` | `EXPECTED` |
| `ESTIMATED`, `USER_ENTERED` | `ESTIMATED` |
| Other | `UNCLASSIFIED_LEGACY` |

## Confirmation Requirements

Mutations from estimated → confirmed must:

1. Require authentication and ownership
2. Validate state transition
3. Record actor, timestamp, and evidence where available
4. Emit security audit event
5. Recalculate affected summaries

Unknown legacy values are **not** backfilled as confirmed.
