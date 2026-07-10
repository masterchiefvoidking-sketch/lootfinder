import type { TimelineEvent } from "./types";

export type TimelineCategory = TimelineEvent["category"] | "all";

export function aggregateTimeline(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => b.date.getTime() - a.date.getTime());
}

export function filterTimeline(
  events: TimelineEvent[],
  category: TimelineCategory,
): TimelineEvent[] {
  if (category === "all") return events;
  return events.filter((e) => e.category === category);
}

export function groupTimelineByDate(events: TimelineEvent[]): Map<string, TimelineEvent[]> {
  const groups = new Map<string, TimelineEvent[]>();
  for (const event of events) {
    const date = event.date.toISOString().slice(0, 10);
    const list = groups.get(date) ?? [];
    list.push(event);
    groups.set(date, list);
  }
  return groups;
}
