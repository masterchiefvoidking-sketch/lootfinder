import type { PipelineStage } from "@/generated/prisma/client";

export const PIPELINE_STAGES: PipelineStage[] = [
  "NEW",
  "REVIEWED",
  "INTERESTED",
  "RESEARCHING",
  "APPLYING",
  "WAITING",
  "WON",
  "LOST",
  "ARCHIVED",
];

export const PIPELINE_LABELS: Record<PipelineStage, string> = {
  NEW: "New",
  REVIEWED: "Reviewed",
  INTERESTED: "Interested",
  RESEARCHING: "Researching",
  APPLYING: "Applying",
  WAITING: "Waiting",
  WON: "Won",
  LOST: "Lost",
  ARCHIVED: "Archived",
};

export const ACTIVE_PIPELINE_STAGES: PipelineStage[] = [
  "NEW",
  "REVIEWED",
  "INTERESTED",
  "RESEARCHING",
  "APPLYING",
  "WAITING",
];

export const EFFORT_TIME_MINUTES: Record<string, number> = {
  MINIMAL: 15,
  LOW: 45,
  MEDIUM: 120,
  HIGH: 240,
  EXTREME: 480,
};

export const DEFAULT_CHECKLIST = [
  "Read requirements",
  "Verify eligibility",
  "Gather documents",
  "Complete application",
  "Review",
  "Submit",
  "Save confirmation",
  "Schedule follow-up",
];

export const QUICK_REMINDER_OFFSETS = {
  tomorrow: 1,
  threeDays: 3,
  oneWeek: 7,
} as const;
