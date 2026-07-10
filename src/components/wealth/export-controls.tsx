"use client";

import { useState } from "react";
import { exportWealthAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Download, FileText } from "lucide-react";

export function WealthExportControls() {
  const [message, setMessage] = useState<string | null>(null);

  async function download(format: "csv" | "tax") {
    const content = await exportWealthAction(format);
    const blob = new Blob([content], { type: format === "csv" ? "text/csv" : "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = format === "csv" ? "lootfinder-wealth-report.csv" : "lootfinder-tax-summary.txt";
    a.click();
    URL.revokeObjectURL(url);
    setMessage(format === "csv" ? "CSV report downloaded" : "Tax summary downloaded");
    setTimeout(() => setMessage(null), 3000);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => download("csv")}>
        <Download className="h-4 w-4 mr-1.5" />
        Export CSV
      </Button>
      <Button size="sm" variant="outline" onClick={() => download("tax")}>
        <FileText className="h-4 w-4 mr-1.5" />
        Tax Summary
      </Button>
      {message && <span className="text-xs text-muted-foreground">{message}</span>}
    </div>
  );
}
