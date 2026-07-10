"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createPlannerProjectAction } from "@/app/actions";
import { PROJECT_TYPE_LABELS } from "@/lib/planner/types";
import type { ProjectType } from "@/generated/prisma/client";

const PROJECT_TYPES = Object.entries(PROJECT_TYPE_LABELS) as [ProjectType, string][];

export function ProjectPlannerWizard() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("CUSTOM");
  const [budget, setBudget] = useState("");
  const [description, setDescription] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    const result = await createPlannerProjectAction({
      name,
      projectType,
      description,
      estimatedBudget: parseFloat(budget) || 0,
    });
    setLoading(false);
    if (result.projectId) router.push(`/projects/${result.projectId}`);
    else router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-border p-4 space-y-3">
      <h3 className="text-sm font-semibold">Create New Project</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} required />
        <select
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          value={projectType}
          onChange={(e) => setProjectType(e.target.value as ProjectType)}
        >
          {PROJECT_TYPES.map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <Input
          type="number"
          placeholder="Estimated budget ($)"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
        />
        <Input
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <Button type="submit" size="sm" disabled={loading || !name.trim()}>
        {loading ? "Creating..." : "Create Project"}
      </Button>
    </form>
  );
}
