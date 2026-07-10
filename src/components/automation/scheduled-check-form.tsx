"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createScheduledCheckAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CHECK_METHOD_LABELS } from "@/lib/automation";

export function ScheduledCheckForm({
  sources,
}: {
  sources: { id: string; name: string; collectionMethod: string }[];
}) {
  const router = useRouter();
  const [sourceId, setSourceId] = useState(sources[0]?.id ?? "");
  const [interval, setInterval] = useState("WEEKLY");
  const [checkMethod, setCheckMethod] = useState("RSS_FEED");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const result = await createScheduledCheckAction({ sourceId, interval, checkMethod });
    if (result?.error) setError(result.error);
    else router.refresh();
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Schedule a Check</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
          {sources.map((s) => (
            <option key={s.id} value={s.id}>{s.name} ({s.collectionMethod})</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-3">
          <select className="rounded-md border border-border bg-background px-3 py-2 text-sm" value={interval} onChange={(e) => setInterval(e.target.value)}>
            {["MANUAL_ONLY", "DAILY", "WEEKLY", "MONTHLY", "CUSTOM"].map((i) => (
              <option key={i} value={i}>{i.replace(/_/g, " ")}</option>
            ))}
          </select>
          <select className="rounded-md border border-border bg-background px-3 py-2 text-sm" value={checkMethod} onChange={(e) => setCheckMethod(e.target.value)}>
            {Object.entries(CHECK_METHOD_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <Button size="sm" onClick={submit}>Schedule Check</Button>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
