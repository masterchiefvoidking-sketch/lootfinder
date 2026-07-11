# Search Context Capabilities

Registry: `src/lib/search/capabilities.ts`

| Context | Filters | Sorts |
|---------|---------|-------|
| OPPORTUNITY | categories, locations, value range, loot score, verification confidence, deadline, verified/active/noContract/local, statuses, excludedCategories | USER_RANK, NEWEST, DEADLINE, VALUE_HIGH_TO_LOW, LOOT_SCORE, PROFILE_MATCH, VERIFICATION_CONFIDENCE |
| DISCOVERY | categories, locations, value range, loot score, deadline, verified, local, excludedCategories | USER_RANK, NEWEST, DEADLINE, VALUE_HIGH_TO_LOW, LOOT_SCORE |
| MARKETPLACE | categories, locations, value range, tags | PRICE, VALUE_HIGH_TO_LOW, NEWEST |
| SOURCE | tags, sourceTrustLevels | NEWEST |
| PROJECT | categories, minimumValueMinor, statuses | USER_RANK, DEADLINE |
| FUNDING | categories, minimumValueMinor, statuses | VALUE_HIGH_TO_LOW, DEADLINE |
| RADAR | categories, minimumLootScore, deadline, verifiedOnly | USER_RANK, NEWEST |

## Validation

`assertFilterSupported(context, key)` and `assertSortSupported(context, field)` throw on unsupported combinations.

Client-supplied context must be a finite `SearchContext` enum value — no arbitrary model names.

## Ranking

`USER_RANK` uses Phase 2B `getRankedOpportunitiesForUser` — no new ranking formula introduced in Phase 2E.
