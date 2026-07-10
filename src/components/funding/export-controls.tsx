"use client";

import { useState } from "react";
import { exportFundingAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Download, FileText } from "lucide-react";

export function FundingExportControls({ projectId }: { projectId: string }) {
  const [message, setMessage] = useState<string | null>(null);

  async function download(format: "csv" | "summary") {
    const content = await exportFundingAction(projectId, format);
    const blob = new Blob([content], { type: format === "csv" ? "text/csv" : "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = format === "csv" ? "funding-stack-report.csv" : "funding-summary.txt";
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Downloaded");
    setTimeout(() => setMessage(null), 2000);
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => download("csv")}>
        <Download className="h-4 w-4 mr-1.5" />
        Export CSV
      </Button>
      <Button size="sm" variant="outline" onClick={() => download("summary")}>
        <FileText className="h-4 w-4 mr-1.5" />
        Summary
      </Button>
      {message && <span className="text-xs text-muted-foreground">{message}</span>}
    </div>
  );
}
