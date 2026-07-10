import type { DiscoveryAnalytics } from "./types";

export interface SearchEvent {
  query: string;
  filters: Record<string, unknown>;
  resultCount: number;
  clicked?: boolean;
  saved?: boolean;
  applied?: boolean;
  abandoned?: boolean;
  category?: string;
  timestamp: Date;
}

export function computeAnalytics(events: SearchEvent[]): DiscoveryAnalytics {
  const searches = events.filter((e) => !e.clicked && !e.saved && !e.applied);
  const clicks = events.filter((e) => e.clicked);
  const saves = events.filter((e) => e.saved);
  const applications = events.filter((e) => e.applied);
  const abandoned = events.filter((e) => e.abandoned);

  const categoryCounts: Record<string, number> = {};
  const queryCounts: Record<string, number> = {};
  const filterCounts: Record<string, number> = {};

  for (const event of events) {
    if (event.category) {
      categoryCounts[event.category] = (categoryCounts[event.category] ?? 0) + 1;
    }
    if (event.query) {
      queryCounts[event.query] = (queryCounts[event.query] ?? 0) + 1;
    }
    for (const key of Object.keys(event.filters)) {
      if (event.filters[key]) {
        filterCounts[key] = (filterCounts[key] ?? 0) + 1;
      }
    }
  }

  const totalSearches = searches.length || events.length;
  const totalClicks = clicks.length;
  const clickThroughRate = totalSearches > 0 ? totalClicks / totalSearches : 0;
  const abandonmentRate = totalSearches > 0 ? abandoned.length / totalSearches : 0;

  const applyEvents = applications.filter((e) => e.timestamp);
  let avgSearchToApplyDays = 0;
  if (applyEvents.length > 0) {
    avgSearchToApplyDays = applyEvents.length;
  }

  return {
    totalSearches,
    totalClicks,
    clickThroughRate: Math.round(clickThroughRate * 100) / 100,
    abandonmentRate: Math.round(abandonmentRate * 100) / 100,
    topCategories: Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([category, count]) => ({ category, count })),
    topQueries: Object.entries(queryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([query, count]) => ({ query, count })),
    avgSearchToApplyDays,
    topFilters: Object.entries(filterCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([filter, count]) => ({ filter, count })),
  };
}

export function mergeAnalytics(
  existing: Partial<DiscoveryAnalytics>,
  fresh: DiscoveryAnalytics
): DiscoveryAnalytics {
  return {
    totalSearches: (existing.totalSearches ?? 0) + fresh.totalSearches,
    totalClicks: (existing.totalClicks ?? 0) + fresh.totalClicks,
    clickThroughRate: fresh.clickThroughRate,
    abandonmentRate: fresh.abandonmentRate,
    topCategories: fresh.topCategories,
    topQueries: fresh.topQueries,
    avgSearchToApplyDays: fresh.avgSearchToApplyDays,
    topFilters: fresh.topFilters,
  };
}
