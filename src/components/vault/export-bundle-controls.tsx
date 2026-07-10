"use client";

import { useState } from "react";
import { exportBundleAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Download, AlertTriangle } from "lucide-react";

export function ExportBundleControls({
  applicationId,
  hasSensitive,
}: {
  applicationId: string;
  hasSensitive: boolean;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function download(format: "CSV_METADATA" | "CHECKLIST", includeSensitive: boolean) {
    const result = await exportBundleAction(applicationId, format, includeSensitive, confirmed || !hasSensitive);
    if (result.error) {
      setMessage(result.error);
      return;
    }
    if (result.content) {
      const blob = new Blob([result.content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `application-${format.toLowerCase()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Export downloaded");
    }
  }

  return (
    <div className="space-y-2">
      {hasSensitive && (
        <label className="flex items-center gap-2 text-xs text-amber-600">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          <AlertTriangle className="h-3 w-3" />
          I confirm including sensitive documents in export
        </label>
      )}
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => download("CSV_METADATA", false)}>
          <Download className="h-4 w-4 mr-1" />
          Export CSV
        </Button>
        <Button size="sm" variant="outline" onClick={() => download("CHECKLIST", false)}>
          Checklist
        </Button>
        {hasSensitive && confirmed && (
          <Button size="sm" variant="outline" onClick={() => download("CSV_METADATA", true)}>
            Export with Sensitive
          </Button>
        )}
      </div>
      {message && <p className="text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}
