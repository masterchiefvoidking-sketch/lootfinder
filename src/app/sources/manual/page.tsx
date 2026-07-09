"use client";

import { useState } from "react";
import Link from "next/link";
import { createManualDraftAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import { ArrowLeft } from "lucide-react";

export default function ManualAddPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await createManualDraftAction(new FormData(e.currentTarget));
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources"><ArrowLeft className="h-4 w-4" /> Sources</Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold">Manual Add</h1>
        <p className="text-sm text-muted-foreground">Goes to review queue before appearing on dashboard.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="rounded-md border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</div>}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Opportunity Details</CardTitle>
            <CardDescription>Paste what you found — LootFinder scores it after approval.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select id="category" name="category" required defaultValue="GRANTS">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="estimatedValue">Estimated Value ($)</Label>
                <Input id="estimatedValue" name="estimatedValue" type="number" min="0" defaultValue="0" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sourceUrl">URL</Label>
              <Input id="sourceUrl" name="sourceUrl" type="url" placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="summary">Description *</Label>
              <Textarea id="summary" name="summary" required rows={3} placeholder="What is this opportunity?" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline</Label>
                <Input id="deadline" name="deadline" type="date" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="locationLimits">Location</Label>
                <Input id="locationLimits" name="locationLimits" placeholder="Nationwide, Austin TX..." />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="eligibility">Eligibility Notes</Label>
              <Textarea id="eligibility" name="eligibility" rows={2} />
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Adding to queue..." : "Add to Review Queue"}
        </Button>
      </form>
    </div>
  );
}
