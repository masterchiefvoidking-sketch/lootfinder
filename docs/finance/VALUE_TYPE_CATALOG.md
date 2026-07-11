# Financial Value Type Catalog

**Version:** `financial-truth-v1`

## Benefit Types

| Type | Counts As Benefit | Notes |
|------|-------------------|-------|
| `GRANT` | Yes (when confirmed) | Not earned until received |
| `REBATE` | Yes (when paid) | Advertised ≠ confirmed |
| `CASH_REWARD` | Yes | |
| `DISCOUNT` | Savings | Requires purchase confirmation |
| `COUPON` | Savings | Estimate until redeemed |
| `PRICE_SAVINGS` | Savings | Requires evidence |
| `TAX_CREDIT` | Pipeline only until applied | Not tax advice |
| `FUNDING` | Context-dependent | Grant vs loan distinguished |
| `BUSINESS_INCENTIVE` | Yes | |
| `UTILITY_INCENTIVE` | Savings | |
| `REFUND` | Yes | |

## Cost Types

| Type | Counts As Cost |
|------|----------------|
| `PURCHASE_COST` | Yes |
| `APPLICATION_COST` | Yes |
| `TRAVEL_COST` | Yes |
| `FEE` | Yes |
| `INTEREST_COST` | Yes |
| `TIME_COST` | Only if user configured hourly rate |
| `PROJECT_COST` | Yes |
| `OTHER` | Case-by-case |

## Non-Income Types

| Type | Treatment |
|------|-----------|
| `LOAN_PROCEEDS` | Cash inflow; **not** earned benefit |
| `LOAN_LIABILITY` | Principal obligation |
| `ASSET_VALUE` | Portfolio reporting; **not** cash received |

## Rules

- Loan proceeds do not increase confirmed net benefit or ROI numerator.
- Asset market value does not count as money received.
- Tax credits remain estimated until applied or refunded.
- Program maximums are `ESTIMATED`, not user gains.

Implementation: `src/lib/finance/events.ts` projection functions.
