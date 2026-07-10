"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  pauseLearningAction,
  resetLearningAction,
  resetPreferencesAction,
  exportLearningAction,
  importLearningAction,
  toggleLearningAction,
  createGoalAction,
  deleteGoalAction,
} from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { GOAL_TYPE_LABELS } from "@/lib/intelligence/goals";
import type { GoalProgress } from "@/lib/intelligence";
import { Settings, Download, Upload, RotateCcw, Pause, Play } from "lucide-react";

export function IntelligenceControls({
  learningEnabled,
  learningPaused,
  goals,
}: {
  learningEnabled: boolean;
  learningPaused: boolean;
  goals: GoalProgress[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [importJson, setImportJson] = useState("");

  async function act(fn: () => Promise<unknown>, successMsg: string) {
    await fn();
    setMessage(successMsg);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Learning Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            You control all personalization. Learning data stays local. Behavioral data is never sold or shared.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => act(() => toggleLearningAction(!learningEnabled), learningEnabled ? "Learning disabled" : "Learning enabled")}
            >
              {learningEnabled ? "Disable Learning" : "Enable Learning"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => act(() => pauseLearningAction(!learningPaused), learningPaused ? "Learning resumed" : "Learning paused")}
            >
              {learningPaused ? <Play className="h-3 w-3 mr-1" /> : <Pause className="h-3 w-3 mr-1" />}
              {learningPaused ? "Resume" : "Pause"} Learning
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => act(() => resetPreferencesAction(), "Preferences reset")}
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset Preferences
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                if (confirm("Reset all learning history? This cannot be undone.")) {
                  act(() => resetLearningAction(), "All learning data reset");
                }
              }}
            >
              Full Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export / Import
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              const data = await exportLearningAction(false);
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `lootfinder-intelligence-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export Learning Data
          </Button>
          <div className="space-y-2">
            <textarea
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm min-h-[80px]"
              placeholder="Paste exported JSON to import preferences…"
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                const result = await importLearningAction(importJson);
                setMessage(result?.error ?? "Preferences imported");
                router.refresh();
              }}
            >
              <Upload className="h-3 w-3 mr-1" />
              Import
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Goals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {goals.map((g) => (
            <div key={g.id} className="flex items-center justify-between gap-2 text-sm border-b border-border pb-2">
              <div>
                <p className="font-medium">{g.title}</p>
                <p className="text-muted-foreground">
                  {g.currentValue}{g.targetValue != null ? ` / ${g.targetValue}` : ""} — {g.percent}%
                </p>
                <div className="mt-1 h-1.5 w-full max-w-xs rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${g.percent}%` }}
                  />
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => act(() => deleteGoalAction(g.id), "Goal removed")}>
                Remove
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2 pt-2">
            {(["FIND_GRANT_MONTHLY", "FOCUS_LOCAL", "INCREASE_SAVINGS"] as const).map((type) => (
              <Button
                key={type}
                size="sm"
                variant="outline"
                onClick={() => act(() => createGoalAction(type, GOAL_TYPE_LABELS[type] ?? type), "Goal added")}
              >
                + {GOAL_TYPE_LABELS[type]}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {message && <p className="text-sm text-muted-foreground">{message}</p>}
    </div>
  );
}
