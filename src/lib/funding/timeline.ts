import type { TimelineEvent } from "./types";
import type { FundingValueStatus } from "./types";

export interface TimelineSource {
  name: string;
  applicationDeadline?: Date | null;
  expectedPaymentDate?: Date | null;
  reviewPeriodDays?: number | null;
  valueStatus: FundingValueStatus;
}

export function buildProjectTimeline(
  sources: TimelineSource[],
  targetCompletionDate?: Date | null
): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  for (const source of sources) {
    if (source.applicationDeadline) {
      events.push({
        title: `Application deadline: ${source.name}`,
        date: source.applicationDeadline,
        type: "deadline",
        status: source.valueStatus,
        sourceName: source.name,
      });
    }
    if (source.reviewPeriodDays && source.applicationDeadline) {
      const reviewEnd = new Date(source.applicationDeadline);
      reviewEnd.setDate(reviewEnd.getDate() + source.reviewPeriodDays);
      events.push({
        title: `Expected review complete: ${source.name}`,
        date: reviewEnd,
        type: "milestone",
        status: "ESTIMATED",
        sourceName: source.name,
      });
    }
    if (source.expectedPaymentDate) {
      events.push({
        title: `Expected payment: ${source.name}`,
        date: source.expectedPaymentDate,
        type: "payment",
        status: source.valueStatus,
        sourceName: source.name,
      });
    }
  }

  if (targetCompletionDate) {
    events.push({
      title: "Project completion target",
      date: targetCompletionDate,
      type: "completion",
      status: "confirmed",
    });
  }

  return events
    .filter((e) => e.date)
    .sort((a, b) => (a.date!.getTime() - b.date!.getTime()));
}
