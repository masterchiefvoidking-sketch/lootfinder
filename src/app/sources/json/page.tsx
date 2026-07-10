"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { importOpportunitiesAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

const SAMPLE = `{
  "opportunities": [
    {
      "title": "Manufacturer Tool Rebate",
      "category": "REBATES",
      "summary": "Buy qualifying power tools, get $50 mail-in rebate.",
      "estimatedValue": 50,
      "effortLevel": "LOW",
      "sourceUrl": "https://example.com/rebate",
      "eligibility": "US residents"
    }
  ]
}`;

export default function JsonImportPage() {
  const [jsonText, setJsonText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleImport() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const result = await importOpportunitiesAction(jsonText);
    if (result.error) setError(result.error);
    else setSuccess(`Queued ${result.count} items, ${result.duplicates ?? 0} duplicates.`);
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources"><ArrowLeft className="h-4 w-4" /> Sources</Link>
      </Button>
      <div>
        <h1 className="text-2xl font-bold">JSON Import</h1>
        <p className="text-sm text-muted-foreground">Bulk import via JSON — goes to review queue.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">JSON Import</CardTitle>
          <CardDescription>Object with &quot;opportunities&quot; array.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <div className="rounded-md border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</div>}
          {success && <div className="rounded-md border border-emerald-500/50 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">{success}</div>}
          <Textarea value={jsonText} onChange={(e) => setJsonText(e.target.value)} rows={12} className="font-mono text-xs" placeholder={SAMPLE} />
          <div className="flex gap-2">
            <Button onClick={handleImport} disabled={loading || !jsonText.trim()}>{loading ? "Importing..." : "Import to Queue"}</Button>
            <Button variant="outline" onClick={() => setJsonText(SAMPLE)}>Load Sample</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
