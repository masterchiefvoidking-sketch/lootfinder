import { DEFAULT_CHECKLIST } from "./constants";

export interface ChecklistItemDraft {
  order: number;
  title: string;
}

export function generateDefaultChecklist(): ChecklistItemDraft[] {
  return DEFAULT_CHECKLIST.map((title, i) => ({ order: i + 1, title }));
}

export function checklistProgress(items: { isCompleted: boolean }[]): {
  completed: number;
  total: number;
  percent: number;
} {
  const total = items.length;
  const completed = items.filter((i) => i.isCompleted).length;
  return { completed, total, percent: total ? Math.round((completed / total) * 100) : 0 };
}
