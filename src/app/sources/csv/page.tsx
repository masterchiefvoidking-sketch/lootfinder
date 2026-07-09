"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { importCsvAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CSV_TEMPLATE } from "@/lib/sources/csv-parser";
import { ArrowLeft, Download } from "lucide-react";

export default function CsvImportPage() {
  const [csvText, setCsvText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleImport() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const result = await importCsvAction(csvText, "import.csv");
    if (result.error) {
      setError(result.error);
    } else {
      const warnings = result.parseErrors?.length ? ` (${result.parseErrors.length} parse warnings)` : "";
      setSuccess(`Queued ${result.created} items, ${result.duplicates} duplicates flagged.${warnings}`);
      router.refresh();
    }
    setLoading(false);
  }

  function downloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lootfinder-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources"><ArrowLeft className="h-4 w-4" /> Sources</Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold">CSV Import</h1>
        <p className="text-sm text-muted-foreground">
          Import from official downloadable CSV files. Items go to review queue.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">CSV Template</CardTitle>
          <CardDescription>
            Columns: title, category, source, url, value, deadline, location, eligibility, description
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <div className="rounded-md border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</div>}
          {success && <div className="rounded-md border border-emerald-500/50 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">{success}</div>}
          <Textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} rows={12} className="font-mono text-xs" placeholder={CSV_TEMPLATE} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleImport} disabled={loading || !csvText.trim()}>
              {loading ? "Importing..." : "Import to Review Queue"}
            </Button>
            <Button variant="outline" onClick={() => setCsvText(CSV_TEMPLATE)}>Load Sample</Button>
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="h-4 w-4" /> Download Template
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/sources/review">View Queue →</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
