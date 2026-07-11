# Vendor Model

Vendor intelligence is **evidence-backed** — no subjective ratings without documentation.

## BusinessVendor

| Field | Purpose |
|-------|---------|
| `name`, `vendorType` | Identity (configurable `VendorType` enum) |
| `trades` | JSON array — trades served |
| `isPreferred` | User preference flag |
| `reliabilityEvidence` | Text evidence for reliability claims |
| `avgSavingsEvidence` | Documented average savings |
| `promotionCadence` | Known rebate/promotion timing |
| `warrantyInfo`, `trainingPrograms`, `certificationPrograms` | Structured notes |

## VendorPromotion

Tracked promotions with `valueEstimate`, `evidenceUrl`, and optional `expiresAt`. Linked to bundles via `OpportunityBundleItem`.

## Intelligence Summary

`getVendorIntelligenceSummary()` returns counts and top vendors for the business dashboard. Promotions are counted separately from vendor records.

## API

- `listVendors`, `createVendor`, `addVendorPromotion` — `src/lib/business/vendors.ts`
- Server actions: `src/app/business/actions.ts`
