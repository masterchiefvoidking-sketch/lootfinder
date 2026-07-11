import type { OfflineMutation, SyncEngineState } from "../types";
import { countPendingMutations, retryDelayMs, shouldRetryMutation, sortMutationsForSync } from "../offline-queue";
import { listQueuedMutations, removeMutation, updateMutation } from "./offline-queue-client";
import { getBatteryLow, getNetworkState, shouldDeferSync } from "./network";

export type SyncHandler = (mutation: OfflineMutation) => Promise<{
  ok: boolean;
  conflict?: boolean;
  error?: string;
}>;

export async function getSyncEngineState(): Promise<SyncEngineState> {
  const net = getNetworkState();
  const batteryLow = await getBatteryLow();
  const mutations = await listQueuedMutations();
  const counts = countPendingMutations(mutations);
  const lastSynced = mutations
    .filter((m) => m.status === "synced")
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];

  return {
    online: net.online,
    syncing: mutations.some((m) => m.status === "syncing"),
    lastSyncAt: lastSynced?.updatedAt ?? null,
    pendingCount: counts.pending,
    conflictCount: counts.conflict,
    failedCount: counts.failed,
    batteryLow,
    connectionType: net.connectionType,
  };
}

export async function runSyncCycle(handler: SyncHandler): Promise<SyncEngineState> {
  const state = await getSyncEngineState();
  if (shouldDeferSync(state)) return state;

  const mutations = sortMutationsForSync(await listQueuedMutations());
  for (const mutation of mutations) {
    if (mutation.status !== "queued" && mutation.status !== "failed") continue;
    if (mutation.status === "failed" && !shouldRetryMutation(mutation)) continue;

    const syncing = {
      ...mutation,
      status: "syncing" as const,
      updatedAt: new Date().toISOString(),
    };
    await updateMutation(syncing);

    try {
      const result = await handler(syncing);
      if (result.ok) {
        await removeMutation(mutation.id);
      } else if (result.conflict) {
        await updateMutation({
          ...syncing,
          status: "conflict",
          lastError: result.error,
          updatedAt: new Date().toISOString(),
        });
      } else {
        await updateMutation({
          ...syncing,
          status: "failed",
          attempts: mutation.attempts + 1,
          lastError: result.error ?? "Sync failed",
          updatedAt: new Date().toISOString(),
        });
        await new Promise((r) => setTimeout(r, retryDelayMs(mutation.attempts)));
      }
    } catch (err) {
      await updateMutation({
        ...syncing,
        status: "failed",
        attempts: mutation.attempts + 1,
        lastError: err instanceof Error ? err.message : "Sync error",
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return getSyncEngineState();
}
