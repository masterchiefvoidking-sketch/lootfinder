# Construction & Business Wealth Architecture

Campaign 5 extends LootFinder into a **Business Wealth Discovery Platform** for construction companies, contractors, and small business owners.

## Design Principles

- **Evidence-based** — every opportunity traces to user data or verified sources
- **Explainable** — business wealth scoring exposes signal breakdowns
- **Permission-aware** — profile scope and ownership enforced on all reads/writes
- **User-controlled** — no automatic bid or application submission
- **Extend, don't replace** — canonical ranking (`BUSINESS_WEALTH` context) augments existing factors

## Module Layout

```
src/lib/business/
  domains.ts      — 13 canonical opportunity domains
  scoring.ts      — explainable business wealth signals
  vendors.ts      — vendor profiles and promotions
  bundles.ts      — stacked opportunity bundles with ROI totals
  playbooks.ts    — reusable project playbooks
  calendar.ts     — business deadline calendar
  field-capture.ts — mobile field workflows → opportunities
  dashboard.ts    — executive business wealth aggregation
```

## Data Model

Prisma models: `OpportunityDomainTag`, `BusinessVendor`, `VendorPromotion`, `OpportunityBundle`, `OpportunityBundleItem`, `BusinessPlaybook`, `FieldCapture`, `BusinessCalendarEntry`.

`UserProfile` gains contractor fields: trades, licenses, states served, NAICS, certifications, fleet, preferred manufacturers/suppliers, target project size.

## Ranking Integration

`BUSINESS_WEALTH` context adds a `businessWealth` factor (20% weight) computed by `computeBusinessWealthSignals()` and wired in `toRankableInputs()`.

## AI Integration

LootLord routes `business_wealth_advisor` intents to `adviseBusinessWealth()`, which reads `getBusinessWealthDashboard()` only — no invented opportunities.

## Performance

Dashboard queries use `take` limits on candidates (ranking: 15, equipment: 8, calendar: 100). No full-table scans on opportunity reads.
