# Conflict Resolution

## Detection

`detectFieldCaptureConflict()` compares:
- title, notes, ocrText, localVersion

## Explanation

Human-readable message lists conflicting fields. Shown in field dashboard and sync UI.

## Resolution choices

| Choice | Behavior |
|--------|----------|
| KEEP_LOCAL | Client payload wins |
| KEEP_SERVER | Server payload wins |
| MERGE | Combine notes/OCR; union metadata |

## History

`FieldSyncConflict` stores `localPayload`, `serverPayload`, `resolvedPayload`, and timestamps. Never deletes user work silently.
