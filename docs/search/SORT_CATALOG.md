# Sort Catalog

**Schema:** `SearchSortDefinition { field: SearchSortField; direction: "asc" | "desc" }`

## Fields

| Field | Description |
|-------|-------------|
| `USER_RANK` | Canonical Phase 2B user ranking (default) |
| `NEWEST` | Created/updated recency |
| `DEADLINE` | Opportunity deadline |
| `VALUE_HIGH_TO_LOW` | Estimated value descending |
| `VALUE_LOW_TO_HIGH` | Estimated value ascending |
| `LOOT_SCORE` | Loot score |
| `PROFILE_MATCH` | Profile match score |
| `VERIFICATION_CONFIDENCE` | VEE verification confidence |
| `DISTANCE` | Geographic distance (where supported) |
| `PRICE` | Marketplace price |

## Default

```json
{ "field": "USER_RANK", "direction": "desc" }
```

## Context Validation

Sort fields are validated per context in `SEARCH_CAPABILITIES`. Using `PRICE` outside MARKETPLACE context fails validation.

## Storage

`CanonicalSavedSearch.sortJson` — JSON string. Execution snapshots in `SearchExecution.sortSnapshot`.
