import type { MobileSearchResult, OfflineCacheBundle } from "./types";

export function searchOfflineCache(query: string, cache: OfflineCacheBundle): MobileSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: MobileSearchResult[] = [];

  for (const o of cache.opportunities) {
    if (o.title.toLowerCase().includes(q)) {
      results.push({
        type: "opportunity",
        id: o.id,
        title: o.title,
        subtitle: o.category,
        href: `/opportunities/${o.id}`,
        offline: true,
      });
    }
  }

  for (const p of cache.projects) {
    if (p.name.toLowerCase().includes(q)) {
      results.push({
        type: "project",
        id: p.id,
        title: p.name,
        subtitle: p.status,
        href: `/projects/${p.id}`,
        offline: true,
      });
    }
  }

  for (const t of cache.timeline) {
    if (t.title.toLowerCase().includes(q)) {
      results.push({
        type: "timeline",
        id: t.id,
        title: t.title,
        subtitle: t.eventType,
        href: `/timeline`,
        offline: true,
      });
    }
  }

  for (const c of cache.recentCaptures) {
    if (c.title.toLowerCase().includes(q)) {
      results.push({
        type: "capture",
        id: c.id,
        title: c.title,
        subtitle: c.captureType,
        href: `/field`,
        offline: true,
      });
    }
  }

  return results.slice(0, 20);
}
