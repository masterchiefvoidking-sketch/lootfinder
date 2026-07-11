import type { ProjectTaskStatus, ProjectTaskPriority } from "@/generated/prisma/client";

export interface TaskRecord {
  id: string;
  title: string;
  status: ProjectTaskStatus;
  priority: ProjectTaskPriority;
  dueDate: Date | null;
}

const STATUS_ORDER: Record<ProjectTaskStatus, number> = {
  BLOCKED: 0,
  IN_PROGRESS: 1,
  WAITING: 2,
  NOT_STARTED: 3,
  COMPLETED: 4,
};

const PRIORITY_ORDER: Record<ProjectTaskPriority, number> = {
  URGENT: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function canTransitionTask(from: ProjectTaskStatus, to: ProjectTaskStatus): boolean {
  if (from === "COMPLETED" && to !== "COMPLETED") return false;
  if (to === "BLOCKED") return true;
  if (from === "BLOCKED" && to === "IN_PROGRESS") return true;
  const order: ProjectTaskStatus[] = ["NOT_STARTED", "IN_PROGRESS", "WAITING", "COMPLETED"];
  const fromIdx = order.indexOf(from);
  const toIdx = order.indexOf(to);
  return toIdx >= fromIdx || to === "WAITING";
}

export function sortTasks(tasks: TaskRecord[]): TaskRecord[] {
  const now = Date.now();
  return [...tasks].sort((a, b) => {
    if (a.status === "COMPLETED" && b.status !== "COMPLETED") return 1;
    if (b.status === "COMPLETED" && a.status !== "COMPLETED") return -1;
    const pa = PRIORITY_ORDER[a.priority];
    const pb = PRIORITY_ORDER[b.priority];
    if (pa !== pb) return pa - pb;
    const da = a.dueDate?.getTime() ?? Infinity;
    const db = b.dueDate?.getTime() ?? Infinity;
    const aOverdue = da < now;
    const bOverdue = db < now;
    if (aOverdue && !bOverdue) return -1;
    if (bOverdue && !aOverdue) return 1;
    return da - db;
  });
}

export function taskCompletionRate(tasks: TaskRecord[]): number {
  if (tasks.length === 0) return 0;
  const completed = tasks.filter((t) => t.status === "COMPLETED").length;
  return Math.round((completed / tasks.length) * 100);
}

export function outstandingTaskCount(tasks: TaskRecord[]): number {
  return tasks.filter((t) => t.status !== "COMPLETED").length;
}

export function defaultTasksForProjectType(projectType: string): { title: string; priority: ProjectTaskPriority }[] {
  const common = [
    { title: "Define project scope and budget", priority: "HIGH" as ProjectTaskPriority },
    { title: "Research funding opportunities", priority: "HIGH" as ProjectTaskPriority },
    { title: "Gather required documents", priority: "MEDIUM" as ProjectTaskPriority },
  ];
  if (projectType.includes("HOME") || projectType.includes("RENOVATION")) {
    return [
      ...common,
      { title: "Get contractor quotes", priority: "HIGH" as ProjectTaskPriority },
      { title: "Check permit requirements", priority: "MEDIUM" as ProjectTaskPriority },
    ];
  }
  if (projectType.includes("BUSINESS") || projectType.includes("STARTUP")) {
    return [
      ...common,
      { title: "Prepare business plan", priority: "HIGH" as ProjectTaskPriority },
      { title: "Register business entity", priority: "MEDIUM" as ProjectTaskPriority },
    ];
  }
  return common;
}
