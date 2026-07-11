# Search Execution Model

**Model:** `SearchExecution`  
**Statuses:** `PENDING`, `RUNNING`, `COMPLETED`, `FAILED`, `CANCELED`

## Fields

| Field | Purpose |
|-------|---------|
| `userId` | Required owner |
| `savedSearchId` | Optional link to definition |
| `context` | SearchContext at execution time |
| `queryText` | Query snapshot |
| `filtersSnapshot` | Serialized filter JSON |
| `sortSnapshot` | Serialized sort JSON |
| `status` | Execution lifecycle |
| `resultCount` | Count at completion (metadata, may stale) |
| `startedAt` / `completedAt` | Timing |
| `errorCode` / `errorSummary` | Safe error info (no stack traces) |

## Flow

1. `executeSavedSearch` creates `RUNNING` execution
2. Applies ownership-scoped DB filters + canonical ranking
3. Updates execution to `COMPLETED` or `FAILED`
4. Updates `CanonicalSavedSearch.lastExecutedAt`, `lastSuccessfulAt`, `lastResultCount`

## Freshness

UI must show execution timestamp with result counts. Criteria changes after last execution are detectable via `updatedAt > lastExecutedAt`.

## Separation from History

`SearchHistory` records user behavior (views, clicks). `SearchExecution` records server-side search runs. Neither replaces the other.
