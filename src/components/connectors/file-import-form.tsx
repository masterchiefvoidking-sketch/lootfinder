"use client";

import { useState, useTransition } from "react";
import { processFileImportAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FileImportForm() {
  const [fileName, setFileName] = useState("opportunities.csv");
  const [content, setContent] = useState("title,value,description\nSample Grant,1000,Test import");
  const [result, setResult] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await processFileImportAction(fileName, content);
          if ("error" in res) {
            setResult(`Error: ${res.error}`);
          } else {
            setResult(
              `Imported ${res.processed} records (${res.duplicates} duplicates, ${res.failed} failed)`,
            );
          }
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="fileName">File name</Label>
        <Input
          id="fileName"
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          placeholder="data.csv"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="content">File content</Label>
        <Textarea
          id="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={8}
          className="font-mono text-xs"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Importing..." : "Import File"}
      </Button>
      {result && <p className="text-sm text-muted-foreground">{result}</p>}
    </form>
  );
}
