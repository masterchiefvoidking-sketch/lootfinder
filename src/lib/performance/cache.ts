import { listConnectorDefinitions } from "@/lib/connectors/catalog";

let catalogCached: ReturnType<typeof listConnectorDefinitions> | null = null;
let catalogCachedAt = 0;
const TTL_MS = 60_000;

/** Safe cache for static connector registry metadata (no user data). */
export function getCachedConnectorCatalog() {
  const now = Date.now();
  if (!catalogCached || now - catalogCachedAt > TTL_MS) {
    catalogCached = listConnectorDefinitions();
    catalogCachedAt = now;
  }
  return catalogCached;
}

export function clearPerformanceCaches() {
  catalogCached = null;
  catalogCachedAt = 0;
}
