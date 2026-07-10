import type { SearchHistoryAction } from "@/generated/prisma/client";

export interface HistoryEntry {
  id: string;
  query: string;
  filters: Record<string, unknown>;
  resultCount: number;
  action: SearchHistoryAction;
  opportunityId?: string | null;
  createdAt: Date;
}

export function formatHistoryForExport(entries: HistoryEntry[]): string {
  const lines = [
    "LootFinder Search History Export",
    `Exported: ${new Date().toISOString()}`,
    `Total entries: ${entries.length}`,
    "",
    "Date,Action,Query,Results,OpportunityId",
    ...entries.map(
      (e) =>
        `${e.createdAt.toISOString()},${e.action},"${e.query.replace(/"/g, '""')}",${e.resultCount},${e.opportunityId ?? ""}`
    ),
  ];
  return lines.join("\n");
}

export function getRecentQueries(entries: HistoryEntry[], limit = 10): string[] {
  const seen = new Set<string>();
  const recent: string[] = [];
  for (const entry of entries) {
    if (entry.action !== "SEARCHED" || !entry.query) continue;
    const key = entry.query.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    recent.push(entry.query);
    if (recent.length >= limit) break;
  }
  return recent;
}

export function calculateSearchSuccessRate(entries: HistoryEntry[]): number {
  const searches = entries.filter((e) => e.action === "SEARCHED").length;
  const successes = entries.filter((e) => e.action === "APPLIED" || e.action === "SAVED").length;
  if (searches === 0) return 0;
  return Math.round((successes / searches) * 100);
}

export function getFavoriteFilters(entries: HistoryEntry[]): string[] {
  const counts: Record<string, number> = {};
  for (const entry of entries) {
    for (const key of Object.keys(entry.filters)) {
      if (entry.filters[key]) counts[key] = (counts[key] ?? 0) + 1;
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k]) => k);
}
