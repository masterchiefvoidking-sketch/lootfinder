# Radar Integration

## Relationship

```
RadarWatchlist
    savedSearchId → CanonicalSavedSearch
    filters (legacy snapshot, not authoritative when savedSearchId set)
```

## Ownership Split

| Radar owns | Saved search owns |
|------------|-------------------|
| `isActive` monitoring state | Query text |
| `lastCheckedAt` | Structured filters |
| Change detection / snapshots | Sort definition |
| Materiality / alert behavior | Search context |
| Event publication | Notification mode preference |

## Creation

`createWatchlist()` creates a RADAR-context canonical saved search when filters are provided, storing `savedSearchId` on the watchlist.

## Execution

`scanAllWatchlists()` uses `getSavedSearch` + `buildOpportunityWhere` when `savedSearchId` is set. Falls back to legacy embedded filters for unmigrated watchlists. All queries scoped by `userId`.

## Deletion Policy

**DETACH_AND_DISABLE** — `deleteSavedSearch` nulls `savedSearchId` and sets watchlist `isActive: false`. Documented in `PHASE_2E_PRE_IMPLEMENTATION_INVENTORY.md`.

## Notifications

Radar events continue through Phase 2A `publishNotification`. Saved-search execution alone does not emit notifications unless meaningful radar changes occur.
