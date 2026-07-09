import type { TimelineBucket, TimelinePeriod } from "./types";

export interface TimelineEvent {
  date: Date;
  amount: number;
  status: "ESTIMATED" | "EXPECTED" | "CONFIRMED";
  type: "earned" | "saved" | "found" | "claimed" | "hours";
}

function startOfPeriod(date: Date, period: TimelinePeriod): Date {
  const d = new Date(date);
  switch (period) {
    case "DAILY":
      d.setHours(0, 0, 0, 0);
      return d;
    case "WEEKLY": {
      const day = d.getDay();
      d.setDate(d.getDate() - day);
      d.setHours(0, 0, 0, 0);
      return d;
    }
    case "MONTHLY":
      return new Date(d.getFullYear(), d.getMonth(), 1);
    case "QUARTERLY":
      return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
    case "YEARLY":
      return new Date(d.getFullYear(), 0, 1);
    case "LIFETIME":
      return new Date(0);
  }
}

function nextPeriod(start: Date, period: TimelinePeriod): Date {
  const d = new Date(start);
  switch (period) {
    case "DAILY":
      d.setDate(d.getDate() + 1);
      return d;
    case "WEEKLY":
      d.setDate(d.getDate() + 7);
      return d;
    case "MONTHLY":
      d.setMonth(d.getMonth() + 1);
      return d;
    case "QUARTERLY":
      d.setMonth(d.getMonth() + 3);
      return d;
    case "YEARLY":
      d.setFullYear(d.getFullYear() + 1);
      return d;
    case "LIFETIME":
      return new Date();
  }
}

function formatPeriodLabel(start: Date, period: TimelinePeriod): string {
  switch (period) {
    case "DAILY":
      return start.toLocaleDateString();
    case "WEEKLY":
      return `Week of ${start.toLocaleDateString()}`;
    case "MONTHLY":
      return start.toLocaleString("default", { month: "short", year: "numeric" });
    case "QUARTERLY":
      return `Q${Math.floor(start.getMonth() / 3) + 1} ${start.getFullYear()}`;
    case "YEARLY":
      return String(start.getFullYear());
    case "LIFETIME":
      return "Lifetime";
  }
}

export function aggregateTimeline(
  events: TimelineEvent[],
  period: TimelinePeriod,
  rangeStart?: Date,
  rangeEnd?: Date
): TimelineBucket[] {
  if (events.length === 0) return [];

  const sorted = [...events].sort((a, b) => a.date.getTime() - b.date.getTime());
  const start = rangeStart ?? sorted[0].date;
  const end = rangeEnd ?? new Date();

  const buckets: TimelineBucket[] = [];
  let cursor = startOfPeriod(start, period);

  while (cursor <= end) {
    const bucketEnd = nextPeriod(cursor, period);
    const inBucket = sorted.filter((e) => e.date >= cursor && e.date < bucketEnd);

    buckets.push({
      period: formatPeriodLabel(cursor, period),
      startDate: new Date(cursor),
      endDate: new Date(bucketEnd),
      valueFound: inBucket.filter((e) => e.type === "found").reduce((s, e) => s + e.amount, 0),
      valueClaimed: inBucket.filter((e) => e.type === "claimed").reduce((s, e) => s + e.amount, 0),
      valueConfirmed: inBucket
        .filter((e) => e.status === "CONFIRMED")
        .reduce((s, e) => s + e.amount, 0),
      moneySaved: inBucket.filter((e) => e.type === "saved").reduce((s, e) => s + e.amount, 0),
      moneyEarned: inBucket.filter((e) => e.type === "earned").reduce((s, e) => s + e.amount, 0),
      hoursInvested: inBucket.filter((e) => e.type === "hours").reduce((s, e) => s + e.amount, 0),
    });

    cursor = bucketEnd;
    if (period === "LIFETIME") break;
  }

  return buckets;
}
