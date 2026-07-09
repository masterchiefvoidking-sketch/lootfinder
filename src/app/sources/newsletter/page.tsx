"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { importNewsletterAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

const SAMPLE = `Weekly Contractor Deals

SBA Microloan — Up to $50,000
Low-interest loans for small businesses. Apply at https://www.sba.gov/microloans
Deadline: December 31, 2026

DeWalt Pro Rebate — $75 Back
Trade pros get $75 mail-in rebate on qualifying tools.
https://www.dewalt.com/rebate`;

export default function NewsletterPage() {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleExtract() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const result = await importNewsletterAction(text);
    if (result.error) {
      setError(result.error);
    } else {
      setSuccess(`Extracted ${result.extracted} blocks → ${result.count} queued, ${result.duplicates} duplicates.`);
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources"><ArrowLeft className="h-4 w-4" /> Sources</Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold">Newsletter / Email Paste</h1>
        <p className="text-sm text-muted-foreground">
          Paste deal or grant newsletter text. We extract draft opportunities — no mailbox access.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Paste Newsletter Text</CardTitle>
          <CardDescription>Each heading/block becomes a draft card for review.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <div className="rounded-md border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</div>}
          {success && <div className="rounded-md border border-emerald-500/50 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">{success}</div>}
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={14} placeholder={SAMPLE} />
          <div className="flex gap-2">
            <Button onClick={handleExtract} disabled={loading || !text.trim()}>
              {loading ? "Extracting..." : "Extract & Queue Drafts"}
            </Button>
            <Button variant="outline" onClick={() => setText(SAMPLE)}>Load Sample</Button>
            <Button variant="ghost" asChild><Link href="/sources/review">View Queue →</Link></Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
