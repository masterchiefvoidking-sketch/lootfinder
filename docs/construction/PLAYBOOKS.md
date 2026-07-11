# Opportunity Playbooks

Reusable workflows that recommend domains, steps, and estimated savings.

## Default Playbooks

| Slug | Focus |
|------|--------|
| `replace-siding` | Weatherization, utility rebates, supplier discounts |
| `replace-roof` | Storm resiliency, manufacturer programs |
| `window-installation` | Energy rebates, installer certification |
| `fleet-purchase` | EV grants, dealer fleet programs |
| `equipment-replacement` | Surplus, grants, rental vs buy |

## Structure

Each playbook stores:
- `recommendedDomains` — JSON array of `BusinessOpportunityDomain`
- `stepsJson` — ordered action steps
- `estimatedSavings`, `estimatedTimelineDays`

## Bundles

Users create `OpportunityBundle` records referencing a `playbookSlug` and linking opportunities/promotions by `BundleItemRole` (GRANT, REBATE, SUPPLIER_DISCOUNT, etc.).

`recalculateBundleTotals()` sums item values and linked opportunity `estimatedValue`.

## Seeding

`seedPlaybooksIfEmpty()` runs on first playbook list — idempotent.
