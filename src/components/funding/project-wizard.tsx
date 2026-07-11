"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProjectAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

const PROJECT_TYPES = [
  "ENERGY_EFFICIENCY", "SOLAR", "HVAC", "EQUIPMENT_PURCHASE", "VEHICLE_PURCHASE",
  "BUSINESS_STARTUP", "HOME_RENOVATION", "CONSTRUCTION", "TECHNOLOGY",
];

export function ProjectWizard() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("");
  const [location, setLocation] = useState("");
  const [projectType, setProjectType] = useState("ENERGY_EFFICIENCY");
  const [isBusiness, setIsBusiness] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !budget) return;
    const result = await createProjectAction({
      name: name.trim(),
      projectType,
      estimatedBudget: parseFloat(budget),
      location,
      isBusiness,
    });
    if (result.projectId) {
      router.push(`/funding/${result.projectId}`);
    }
    router.refresh();
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} size="sm">
        <Plus className="h-4 w-4 mr-1.5" />
        New Project
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Project Wizard</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
          <Input placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input placeholder="Estimated budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} required />
          <Input placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
          <select
            className="h-9 rounded-md border border-border bg-background px-2 text-sm"
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
          >
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isBusiness} onChange={(e) => setIsBusiness(e.target.checked)} />
            Business project
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" size="sm">Create Project</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
