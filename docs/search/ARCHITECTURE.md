# Saved Search Architecture

**Version:** `saved-search-v1`  
**Filter schema:** `search-filters-v1`

## Overview

LootFinder uses one canonical saved-search domain at `src/lib/search/`. All reusable search definitions (opportunity, discovery, radar criteria) write to `CanonicalSavedSearch`. Execution is recorded in `SearchExecution`. Search behavior history remains in `SearchHistory`.

## Components

```
CanonicalSavedSearch (definition)
    ↓ executeSavedSearch()
SearchExecution (run record)
    ↓ getRankedOpportunitiesForUser()
Ranked results (Phase 2B engine)

RadarWatchlist.savedSearchId → CanonicalSavedSearch (reference, not duplicate)
SearchHistory → separate behavior log (not configuration)
SavedSearch (sources) → external URL bookmarks (not executable opportunity search)
```

## Service API

Location: `src/lib/search/saved-search-service.ts`

| Method | Purpose |
|--------|---------|
| `createSavedSearch` | Create user-owned definition |
| `updateSavedSearch` | Update with re-validation |
| `getSavedSearch` | Load single (ownership enforced) |
| `listSavedSearches` | List with optional context/profile filter |
| `deleteSavedSearch` | Delete with radar detach policy |
| `duplicateSavedSearch` | Clone definition |
| `activateSavedSearch` / `deactivateSavedSearch` | Toggle `isActive` |
| `executeSavedSearch` | Run with ranking + execution record |
| `previewSavedSearch` | Ad-hoc preview without persisting |
| `countSavedSearchResults` | Efficient count query |

## Security

- Required `userId` on every saved search and execution
- `assertCanonicalSavedSearchOwned` / `assertSearchExecutionOwned` in `src/lib/auth/ownership.ts`
- Profile-scoped searches verify profile ownership via `assertProfileOwned`
- Cross-user access returns `AuthorizationError` (no existence leak)

## UI

- `/searches` — canonical management (context filters, execution metadata)
- `/discover/saved` — redirects to `/searches`
- Source bookmarks remain at `/sources/saved-searches`
