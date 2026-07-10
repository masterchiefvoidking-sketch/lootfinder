"use client";

import { useState } from "react";
import Link from "next/link";
import { createUrlCaptureAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import { ArrowLeft } from "lucide-react";

export default function UrlCapturePage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await createUrlCaptureAction(new FormData(e.currentTarget));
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
        <h1 className="text-2xl font-bold">URL Capture</h1>
        <p className="text-sm text-muted-foreground">
          Paste a URL you found while browsing. Add a summary before approving — no automated fetching.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="rounded-md border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</div>}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Capture URL</CardTitle>
            <CardDescription>We store the link — you provide the summary from what you saw.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="url">URL *</Label>
              <Input id="url" name="url" type="url" required placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="title">Title (optional)</Label>
              <Input id="title" name="title" placeholder="Auto-filled from domain if empty" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="summary">Summary (optional now, needed before approve)</Label>
              <Textarea id="summary" name="summary" rows={3} placeholder="What did you see on this page?" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select id="category" name="category" defaultValue="FREEBIES">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="estimatedValue">Estimated Value ($)</Label>
                <Input id="estimatedValue" name="estimatedValue" type="number" min="0" defaultValue="0" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="deadline">Deadline</Label>
              <Input id="deadline" name="deadline" type="date" />
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Capturing..." : "Capture URL to Queue"}
        </Button>
      </form>
    </div>
  );
}
