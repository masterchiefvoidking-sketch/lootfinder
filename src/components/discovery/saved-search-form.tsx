"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveOpportunitySearchAction } from "@/app/actions";

export function SavedSearchForm({ query, filters }: { query?: string; filters?: Record<string, unknown> }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    await saveOpportunitySearchAction({ name, query, filters });
    setSaved(true);
    setSaving(false);
  }

  if (saved) {
    return <p className="text-sm text-green-500">Saved search created!</p>;
  }

  return (
    <form onSubmit={handleSave} className="flex gap-2 items-end">
      <div className="flex-1">
        <Input
          placeholder="Name this search..."
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <Button type="submit" size="sm" disabled={saving || !name.trim()}>
        {saving ? "Saving..." : "Save Search"}
      </Button>
    </form>
  );
}
