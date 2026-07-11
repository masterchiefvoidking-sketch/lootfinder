# Sync Engine

## Client (`runSyncCycle`)

1. Check network + battery (`shouldDeferSync`)
2. Sort mutations FIFO
3. POST each to `syncFieldCaptureAction`
4. Remove on success; mark conflict/failed with explanation
5. Retry with backoff on failure

## Server (`syncFieldCaptureFromClient`)

- **Idempotent** via `clientMutationId`
- **Conflict detection** when local version ≤ server version and fields differ
- Creates `FieldSyncConflict` record — never silent overwrite
- Optional opportunity creation via existing `processOpportunity()`

## Resolution (`resolveFieldSyncConflict`)

User choices: `KEEP_LOCAL`, `KEEP_SERVER`, `MERGE`  
History preserved in `resolvedPayload` and conflict record.

## Awareness

- Network: `navigator.onLine`, `effectiveType`
- Battery: defers sync on low battery + slow connection
- Bandwidth: no large media in sync payload — media refs only
