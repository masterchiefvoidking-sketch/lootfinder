import type { OfflineCacheBundle } from "../types";
import { offlineCacheKey } from "../security";
import { STORES, idbPut, idbGet } from "./offline-store";

export async function saveOfflineCache(userId: string, bundle: OfflineCacheBundle): Promise<void> {
  await idbPut(STORES.cache, {
    key: offlineCacheKey(userId, "bundle"),
    userId,
    data: bundle,
    updatedAt: new Date().toISOString(),
  });
}

export async function loadOfflineCache(userId: string): Promise<OfflineCacheBundle | null> {
  const row = await idbGet<{ data: OfflineCacheBundle }>(STORES.cache, offlineCacheKey(userId, "bundle"));
  return row?.data ?? null;
}

export async function storeMediaBlob(
  id: string,
  blob: Blob,
  meta: Record<string, unknown>,
): Promise<void> {
  await idbPut(STORES.media, { id, blob, meta, createdAt: new Date().toISOString() });
}

export async function getMediaBlob(id: string): Promise<{ blob: Blob; meta: Record<string, unknown> } | null> {
  return idbGet(STORES.media, id);
}
