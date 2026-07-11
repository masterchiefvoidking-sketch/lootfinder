import type { VerificationEventType } from "./types";

export interface TimelineEntry {
  id: string;
  category: string;
  title: string;
  description: string;
  previousValue?: string;
  newValue?: string;
  timestamp: Date;
  eventType?: VerificationEventType;
}

const FIELD_CATEGORIES: Record<string, string> = {
  estimatedValue: "Funding changes",
  deadline: "Deadline changes",
  eligibility: "Eligibility changes",
  requirements: "Document changes",
  summary: "Program status",
  sourceUrl: "Source updates",
  riskLevel: "Policy updates",
};

export function categorizeFieldChange(field: string): string {
  return FIELD_CATEGORIES[field] ?? "Source updates";
}

export function buildTimelineFromDiffs(
  diffs: Array<{
    id: string;
    field: string;
    label: string;
    beforeValue: string;
    afterValue: string;
    createdAt: Date;
  }>,
): TimelineEntry[] {
  return diffs.map((d) => ({
    id: d.id,
    category: categorizeFieldChange(d.field),
    title: d.label || d.field,
    description: `${d.beforeValue} → ${d.afterValue}`,
    previousValue: d.beforeValue,
    newValue: d.afterValue,
    timestamp: d.createdAt,
  }));
}

export function buildTimelineFromEvents(
  events: Array<{
    id: string;
    eventType: VerificationEventType;
    title: string;
    description: string;
    previousValue: string;
    newValue: string;
    createdAt: Date;
  }>,
): TimelineEntry[] {
  return events.map((e) => ({
    id: e.id,
    category: eventCategory(e.eventType),
    title: e.title,
    description: e.description,
    previousValue: e.previousValue || undefined,
    newValue: e.newValue || undefined,
    timestamp: e.createdAt,
    eventType: e.eventType,
  }));
}

function eventCategory(eventType: VerificationEventType): string {
  switch (eventType) {
    case "CONFLICT_DETECTED":
      return "Source updates";
    case "FRESHNESS_UPDATED":
      return "Program status";
    case "STATUS_CHANGED":
      return "Program status";
    case "EVIDENCE_ADDED":
    case "EVIDENCE_REMOVED":
      return "Document changes";
    case "SOURCE_UPDATED":
      return "Source updates";
    default:
      return "Program status";
  }
}

export function mergeTimeline(entries: TimelineEntry[]): TimelineEntry[] {
  return [...entries].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}
