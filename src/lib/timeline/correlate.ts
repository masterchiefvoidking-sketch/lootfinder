import { randomUUID } from "crypto";
import type { PublishTimelineEventInput } from "./types";

/** Generate a correlation ID for a workflow chain. */
export function newCorrelationId(): string {
  return `corr_${randomUUID()}`;
}

/** Continue an existing workflow chain. */
export function continueCorrelation(existing?: string | null): string {
  return existing ?? newCorrelationId();
}

/** Group events into an activity thread (e.g. project lifecycle). */
export function threadIdFor(sourceType: string, sourceId: string): string {
  return `thread_${sourceType}_${sourceId}`;
}

export function correlationKey(input: {
  correlationId?: string | null;
  source?: { type: string; id: string };
}): string | undefined {
  return input.correlationId ?? (input.source ? threadIdFor(input.source.type, input.source.id) : undefined);
}
