"use client";

import { useState } from "react";
import { createSavedSearchAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SavedSearchForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const result = await createSavedSearchAction(new FormData(e.currentTarget));
    if (result?.error) setMessage(result.error);
    else {
      setMessage("Saved search added.");
      (e.target as HTMLFormElement).reset();
    }
    setLoading(false);
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Add Saved Search</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {message && <p className="text-sm text-primary">{message}</p>}
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input id="name" name="name" required placeholder="GovDeals — Fleet Trucks Austin" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="url">Saved Search URL *</Label>
            <Input id="url" name="url" type="url" required placeholder="https://www.govdeals.com/search?..." />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reminderNotes">Reminder</Label>
            <Input id="reminderNotes" name="reminderNotes" placeholder="Check every Monday" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" rows={2} />
          </div>
          <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Search URL"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
