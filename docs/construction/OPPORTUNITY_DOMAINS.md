# Opportunity Domains

Canonical taxonomy for construction and business wealth discovery. Domains are tags and matching hints — not separate scoring engines.

| Domain | Focus |
|--------|--------|
| `CONSTRUCTION_INCENTIVE` | Utility rebates, weatherization, HVAC, roofing, energy programs |
| `GOVERNMENT_GRANT` | Federal, state, county, municipal grants |
| `GOVERNMENT_CONTRACT` | SAM.gov, RFPs, municipal bids, public works |
| `MANUFACTURER_PROGRAM` | Contractor rewards, dealer incentives, certifications |
| `SUPPLIER_PROMOTION` | Building materials, seasonal supplier discounts |
| `SURPLUS_LIQUIDATION` | Government surplus, auctions, fleet sales |
| `COMMERCIAL_LEAD` | Permits, bid notices, redevelopment |
| `REAL_ESTATE` | Tax sales, foreclosures, opportunity zones |
| `EQUIPMENT` | Heavy equipment, trailers, tools |
| `MATERIAL` | Clearance, closeouts, bulk discounts |
| `FUEL_FLEET` | Fleet programs, EV incentives, fuel cards |
| `WORKFORCE` | Training grants, apprenticeship, hiring incentives |
| `INSURANCE` | Premium reduction, safety programs |

## Inference

- `inferDomainFromCategory()` — maps opportunity categories to domains
- `inferDomainFromText()` — keyword inference on title/summary
- `OpportunityDomainTag` — persisted tags with evidence notes (future connector enrichment)

## Category Mapping

Each domain lists associated `OpportunityCategory` values in `BUSINESS_DOMAINS` (`src/lib/business/domains.ts`).
