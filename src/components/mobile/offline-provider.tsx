"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { SyncEngineState } from "@/lib/mobile/types";
import { attachNetworkListeners, getBatteryLow } from "@/lib/mobile/client/network";
import { getSyncEngineState, runSyncCycle } from "@/lib/mobile/client/sync-engine";
import { syncFieldCaptureAction } from "@/app/field/actions";
import type { OfflineMutation } from "@/lib/mobile/types";

interface OfflineContextValue {
  syncState: SyncEngineState;
  refresh: () => Promise<void>;
  triggerSync: () => Promise<void>;
  enqueueAndSync: (mutation: OfflineMutation) => Promise<void>;
}

const OfflineContext = createContext<OfflineContextValue | null>(null);

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const [syncState, setSyncState] = useState<SyncEngineState>({
    online: true,
    syncing: false,
    lastSyncAt: null,
    pendingCount: 0,
    conflictCount: 0,
    failedCount: 0,
    batteryLow: false,
    connectionType: "unknown",
  });

  const refresh = useCallback(async () => {
    const state = await getSyncEngineState();
    setSyncState(state);
  }, []);

  const triggerSync = useCallback(async () => {
    setSyncState((s) => ({ ...s, syncing: true }));
    const state = await runSyncCycle(async (mutation) => {
      if (mutation.type !== "field_capture") {
        return { ok: false, error: "Unsupported mutation type" };
      }
      const payload = mutation.payload as Record<string, unknown>;
      const result = await syncFieldCaptureAction({
        clientMutationId: mutation.clientMutationId,
        captureType: payload.captureType as never,
        title: String(payload.title ?? ""),
        notes: String(payload.notes ?? ""),
        ocrText: String(payload.ocrText ?? ""),
        metadata: (payload.metadata as Record<string, unknown>) ?? {},
        opportunityId: payload.opportunityId as string | undefined,
        projectId: payload.projectId as string | undefined,
        createOpportunity: Boolean(payload.createOpportunity),
        localVersion: Number(payload.localVersion ?? 1),
      });
      return { ok: result.ok, conflict: result.conflict, error: result.explanation };
    });
    setSyncState(state);
  }, []);

  const enqueueAndSync = useCallback(
    async (mutation: OfflineMutation) => {
      const { enqueueMutation } = await import("@/lib/mobile/client/offline-queue-client");
      await enqueueMutation(mutation);
      await refresh();
      if (syncState.online) await triggerSync();
    },
    [refresh, triggerSync, syncState.online],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    const detach = attachNetworkListeners(() => {
      void refresh();
      void triggerSync();
    });
    return () => {
      window.clearTimeout(timer);
      detach();
    };
  }, [refresh, triggerSync]);

  useEffect(() => {
    void getBatteryLow().then((batteryLow) => {
      window.setTimeout(() => setSyncState((s) => ({ ...s, batteryLow })), 0);
    });
  }, []);

  const value = useMemo(
    () => ({ syncState, refresh, triggerSync, enqueueAndSync }),
    [syncState, refresh, triggerSync, enqueueAndSync],
  );

  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>;
}

export function useOffline() {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error("OfflineProvider required");
  return ctx;
}

export function SyncStatusBar() {
  const { syncState, triggerSync } = useOffline();

  return (
    <div
      className="flex items-center justify-between gap-2 rounded-md border border-border bg-secondary/40 px-3 py-2 text-xs"
      role="status"
      aria-live="polite"
    >
      <span>
        {syncState.online ? "Online" : "Offline — changes queued"}
        {syncState.pendingCount > 0 && ` · ${syncState.pendingCount} pending`}
        {syncState.conflictCount > 0 && ` · ${syncState.conflictCount} conflicts`}
      </span>
      <button
        type="button"
        onClick={() => void triggerSync()}
        disabled={!syncState.online || syncState.syncing}
        className="text-primary hover:underline disabled:opacity-50 min-h-[44px] px-2"
      >
        {syncState.syncing ? "Syncing…" : "Sync now"}
      </button>
    </div>
  );
}
