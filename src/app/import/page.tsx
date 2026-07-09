"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { importOpportunitiesAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const SAMPLE_JSON = `{
  "opportunities": [
    {
      "title": "Manufacturer Tool Rebate",
      "category": "REBATES",
      "summary": "Buy qualifying power tools, get $50 mail-in rebate.",
      "estimatedValue": 50,
      "effortLevel": "LOW",
      "sourceUrl": "https://example.com/rebate",
      "eligibility": "US residents, purchase before Dec 31",
      "isOfficialSource": true,
      "hasVerifiedOrg": true
    }
  ]
}`;

export default function ImportPage() {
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
    if (result.error) {
      setError(result.error);
    } else {
      setSuccess(`Imported ${result.count} opportunities successfully.`);
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Import Loot</h1>
        <p className="text-sm text-muted-foreground">
          Bulk import opportunities via JSON. Each entry is scored and risk-checked automatically.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">JSON Import</CardTitle>
          <CardDescription>
            Paste a JSON object with an &quot;opportunities&quot; array. Same fields as manual entry.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-md border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-400">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-md border border-emerald-500/50 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">
              {success}
            </div>
          )}
          <Textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            rows={12}
            placeholder={SAMPLE_JSON}
            className="font-mono text-xs"
          />
          <div className="flex gap-2">
            <Button onClick={handleImport} disabled={loading || !jsonText.trim()}>
              {loading ? "Importing..." : "Import Opportunities"}
            </Button>
            <Button variant="outline" onClick={() => setJsonText(SAMPLE_JSON)}>
              Load Sample
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
