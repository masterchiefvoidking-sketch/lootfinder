# Contractor Profile

The contractor profile extends `UserProfile` for **matching only** — it does not auto-apply or submit on behalf of the user.

## Fields

| Field | Type | Matching use |
|-------|------|----------------|
| `trades` | string[] | Construction relevance in business scoring |
| `licenses` | string[] | Eligibility context (display + future rules) |
| `statesServed` | string[] | Geographic relevance |
| `naicsCodes` | string[] | Grant/contract NAICS matching |
| `certifications` | string[] | MBE/WBE/OSHA etc. |
| `employeeCount` | int | Business size signals |
| `fleetSize` | int | Fleet savings domain relevance |
| `preferredManufacturers` | string[] | Manufacturer program matching |
| `preferredSuppliers` | string[] | Supplier promotion matching |
| `targetProjectSizeMin/Max` | float | Project size fit |

## Profile Type

`CONSTRUCTION_BUSINESS` profile type activates construction relevance boost in `computeBusinessWealthSignals()`.

## UI

Contractor fields appear in **Settings → Profiles** under "Contractor Profile" (`profile-form.tsx`).

## Types

`ProfileForMatching` includes optional contractor fields; `profileToMatchingInput()` parses JSON arrays from Prisma.
