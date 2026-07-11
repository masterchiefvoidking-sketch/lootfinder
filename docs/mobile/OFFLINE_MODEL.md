# Offline Model

## Client storage (IndexedDB)

| Store | Contents |
|-------|----------|
| `mutations` | Queued offline mutations |
| `cache` | Read-only snapshots (opportunities, projects, timeline) |
| `media` | Photos, voice blobs — originals never overwritten |

## Queued mutation types

- `field_capture` — primary offline write path
- `note`, `task_update`, `reminder`, `document_metadata` — reserved for future sync handlers

## Status lifecycle

`queued` → `syncing` → `synced` | `conflict` | `failed`

Failed mutations retry with exponential backoff (max 5 attempts).

## User visibility

`SyncStatusBar` shows online/offline state, pending count, and conflict count. Users can tap **Sync now** when online.

## Security

Sensitive fields redacted before offline persistence via `redactOfflinePayload()`. Cache cleared on logout (`shouldClearCacheOnLogout`).
