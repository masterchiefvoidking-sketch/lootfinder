import type { PipelineStage } from "@/generated/prisma/client";
import type { FollowUpAction } from "./types";

const STAGE_FOLLOWUPS: Record<PipelineStage, FollowUpAction[]> = {
  NEW: [
    { order: 1, title: "Review opportunity details", description: "Read summary and check eligibility basics" },
    { order: 2, title: "Check loot score", description: "Review score breakdown and risk flags" },
  ],
  REVIEWED: [
    { order: 1, title: "Verify eligibility", description: "Confirm you meet all requirements" },
    { order: 2, title: "Read source page", description: "Visit the official source URL" },
    { order: 3, title: "Estimate value", description: "Validate the estimated value for your situation" },
    { order: 4, title: "Check risk flags", description: "Review any scam or burden warnings" },
  ],
  INTERESTED: [
    { order: 1, title: "Verify eligibility", description: "Double-check all eligibility criteria" },
    { order: 2, title: "Read source page", description: "Review official terms and requirements" },
    { order: 3, title: "Estimate value", description: "Calculate realistic value for your case" },
    { order: 4, title: "Check risk flags", description: "Address any risk concerns before proceeding" },
  ],
  RESEARCHING: [
    { order: 1, title: "Gather required documents", description: "List and collect all needed paperwork" },
    { order: 2, title: "Compare alternatives", description: "Check if better options exist" },
    { order: 3, title: "Estimate time investment", description: "Plan how long this will take" },
  ],
  APPLYING: [
    { order: 1, title: "Gather documents", description: "Collect all required documents" },
    { order: 2, title: "Complete form", description: "Fill out application — user submits manually" },
    { order: 3, title: "Review before submitting", description: "Double-check all entries" },
    { order: 4, title: "Save confirmation", description: "Keep proof of submission" },
  ],
  WAITING: [
    { order: 1, title: "Schedule follow-up", description: "Set a reminder to check status" },
    { order: 2, title: "Track expected response date", description: "Note when you expect to hear back" },
  ],
  WON: [
    { order: 1, title: "Record value captured", description: "Log actual value obtained" },
    { order: 2, title: "Upload proof", description: "Save confirmation documents" },
    { order: 3, title: "Mark source quality", description: "Rate how reliable this source was" },
  ],
  LOST: [
    { order: 1, title: "Record outcome", description: "Log what happened for future learning" },
    { order: 2, title: "Note lessons learned", description: "What would you do differently?" },
  ],
  ARCHIVED: [],
};

export function getFollowUpsForStage(stage: PipelineStage): FollowUpAction[] {
  return STAGE_FOLLOWUPS[stage] ?? [];
}

export function followUpToChecklistItems(actions: FollowUpAction[]): { order: number; title: string }[] {
  return actions.map((a) => ({ order: a.order, title: a.title }));
}
