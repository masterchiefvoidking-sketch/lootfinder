import type { TimelineEntry } from "./types";
import type { ProjectMilestoneType } from "@/generated/prisma/client";

export interface TimelineSource {
  id: string;
  title: string;
  date: Date | null;
  type: ProjectMilestoneType | "task" | "deadline";
  isCompleted?: boolean;
  source?: string;
}

export function buildProjectTimeline(sources: TimelineSource[]): TimelineEntry[] {
  const now = Date.now();
  return sources
    .map((s) => {
      let status: TimelineEntry["status"] = "upcoming";
      if (s.isCompleted) status = "completed";
      else if (s.date && s.date.getTime() < now) status = "overdue";
      return {
        id: s.id,
        title: s.title,
        date: s.date,
        type: s.type,
        status,
        source: s.source,
      };
    })
    .sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date.getTime() - b.date.getTime();
    });
}

export function timelineCompletionRate(entries: TimelineEntry[]): number {
  if (entries.length === 0) return 0;
  const completed = entries.filter((e) => e.status === "completed").length;
  return Math.round((completed / entries.length) * 100);
}

export function upcomingDeadlines(entries: TimelineEntry[], limit = 5): TimelineEntry[] {
  const now = Date.now();
  return entries
    .filter((e) => e.date && e.date.getTime() >= now && e.status !== "completed")
    .slice(0, limit);
}

export function defaultMilestones(
  projectType: string,
  targetDate?: Date | null
): { title: string; milestoneType: ProjectMilestoneType; offsetDays: number }[] {
  const base = [
    { title: "Funding secured", milestoneType: "FUNDING" as ProjectMilestoneType, offsetDays: 30 },
    { title: "Applications submitted", milestoneType: "APPLICATION" as ProjectMilestoneType, offsetDays: 45 },
    { title: "Purchases completed", milestoneType: "PURCHASE" as ProjectMilestoneType, offsetDays: 60 },
    { title: "Project completion", milestoneType: "COMPLETION" as ProjectMilestoneType, offsetDays: 90 },
  ];
  if (projectType.includes("HOME") || projectType.includes("CONSTRUCTION")) {
    base.splice(2, 0, { title: "Permits obtained", milestoneType: "PERMIT" as ProjectMilestoneType, offsetDays: 50 });
    base.splice(3, 0, { title: "Inspection passed", milestoneType: "INSPECTION" as ProjectMilestoneType, offsetDays: 75 });
  }
  return base;
}

export function milestoneDatesFromTarget(
  milestones: { title: string; milestoneType: ProjectMilestoneType; offsetDays: number }[],
  startDate: Date = new Date()
): { title: string; milestoneType: ProjectMilestoneType; targetDate: Date }[] {
  return milestones.map((m) => ({
    title: m.title,
    milestoneType: m.milestoneType,
    targetDate: new Date(startDate.getTime() + m.offsetDays * 24 * 60 * 60 * 1000),
  }));
}

export function toGanttData(entries: TimelineEntry[]): { label: string; start: string; end: string; progress: number }[] {
  return entries
    .filter((e) => e.date)
    .map((e) => ({
      label: e.title,
      start: e.date!.toISOString().split("T")[0],
      end: e.date!.toISOString().split("T")[0],
      progress: e.status === "completed" ? 100 : e.status === "overdue" ? 25 : 0,
    }));
}
