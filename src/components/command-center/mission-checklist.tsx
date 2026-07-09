"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  toggleChecklistAction,
  addChecklistItemAction,
  deleteChecklistItemAction,
} from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { checklistProgress } from "@/lib/command-center/checklist";
import { ListChecks } from "lucide-react";

interface ChecklistItem {
  id: string;
  title: string;
  isCompleted: boolean;
  order: number;
}

export function MissionChecklist({
  opportunityId,
  items: initial,
}: {
  opportunityId: string;
  items: ChecklistItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [newItem, setNewItem] = useState("");
  const progress = checklistProgress(items);

  async function toggle(id: string) {
    await toggleChecklistAction(id, opportunityId);
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, isCompleted: !i.isCompleted } : i))
    );
    router.refresh();
  }

  async function addItem() {
    if (!newItem.trim()) return;
    await addChecklistItemAction(opportunityId, newItem.trim());
    setNewItem("");
    router.refresh();
  }

  async function remove(id: string) {
    await deleteChecklistItemAction(id, opportunityId);
    setItems((prev) => prev.filter((i) => i.id !== id));
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center justify-between">
          <span className="flex items-center gap-2">
            <ListChecks className="h-4 w-4" />
            Mission Checklist
          </span>
          <span className="text-xs font-normal text-muted-foreground">
            {progress.completed}/{progress.total} ({progress.percent}%)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-2 group">
              <input
                type="checkbox"
                checked={item.isCompleted}
                onChange={() => toggle(item.id)}
                className="h-4 w-4 rounded"
              />
              <span className={`flex-1 text-sm ${item.isCompleted ? "line-through text-muted-foreground" : ""}`}>
                {item.title}
              </span>
              <button
                type="button"
                onClick={() => remove(item.id)}
                className="text-xs text-red-400 opacity-0 group-hover:opacity-100"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 pt-2">
          <Input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add checklist item..."
            className="text-sm"
          />
          <Button size="sm" onClick={addItem}>
            Add
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
