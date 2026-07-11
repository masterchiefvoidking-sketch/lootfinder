# Phase 2E Pre-Implementation Inventory

**Date:** July 11, 2026

| Model/Function | Module | Purpose | Owner | Filter Format | Consumers | Duplicate Of | Final Decision |
| -------------- | ------ | ------- | ----- | ------------- | --------- | ------------ | -------------- |
| `OpportunitySavedSearch` | prisma / discovery | Profile-scoped saved opportunity searches | profileId (no userId) | Discovery JSON string | discover/saved, dashboard | CanonicalSavedSearch | Migrate then read-only |
| `SavedOpportunityFilter` | prisma / reports | User filter presets | userId | Discovery JSON | reports | CanonicalSavedSearch DISCOVERY | Migrate then read-only |
| `SavedSearch` | prisma / import-queue | Source URL bookmarks | userId | URL metadata | sources/saved-searches | — | Retain (source domain) |
| `SearchHistory` | prisma / discovery | User search behavior log | profileId | Discovery JSON | discover/history | — | Retain (history only) |
| `SearchQuery` / `SearchRun` | prisma | Execution telemetry | profileId | Legacy JSON | search engine | SearchExecution | Retain legacy; new writes → SearchExecution |
| `RadarWatchlist` | prisma / radar | Monitoring workflow | profileId | Embedded filters JSON | radar/watchlists | Canonical criteria | Retain; add `savedSearchId` FK |
| `MarketplaceWishlist` | prisma / marketplace | Acquisition goals | userId | Item-specific | marketplace | — | Retain; may link search later |
| `saveOpportunitySearch()` | discovery.ts | Create saved search | profile scope | Discovery filters | actions, UI | — | Route to `createSavedSearch()` |
| `getSavedOpportunitySearches()` | discovery.ts | List saved searches | profile scope | — | discover/saved | — | Route to `listSavedSearches()` |
| `saveOpportunityFilter()` | reports.ts | Save filter preset | userId | Record JSON | reports | — | Route to `createSavedSearch()` DISCOVERY |
| `createSavedSearch()` | import-queue | Source bookmark | userId | URL | sources | — | Unchanged (different domain) |
| `createWatchlist()` | radar.ts | Radar monitor | profileId | filters JSON | radar UI | — | Create/link canonical RADAR search |
| `CanonicalSavedSearch` | prisma / search | **Canonical definition** | userId + profileId | search-filters-v1 | discovery, searches, radar | All writable duplicates | **Single writable model** |
| `SearchExecution` | prisma / search | Execution record | userId | Snapshot JSON | executeSavedSearch | SearchRun (partial) | **Canonical execution** |

## Duplicate Writable Paths Removed

- `discovery.seedDiscoveryData` → `createSavedSearch` (no `opportunitySavedSearch.createMany`)
- `reports.saveOpportunityFilter` → `createSavedSearch`
- `deleteSavedOpportunitySearch` → `deleteSavedSearch` via canonical ownership

## Unscoped Queries Fixed

- `radar.scanAllWatchlists` now scopes `opportunity.findMany` by `userId` and uses canonical filters when `savedSearchId` is set.

## Deletion Policy

**DETACH_AND_DISABLE** — deleting a canonical saved search clears `RadarWatchlist.savedSearchId` and sets `isActive: false`.
