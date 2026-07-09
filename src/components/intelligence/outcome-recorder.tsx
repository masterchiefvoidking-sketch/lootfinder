"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { recordOutcomeAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OUTCOME_LABELS, type OutcomeType } from "@/lib/intelligence";
import { Flag } from "lucide-react";

const OUTCOME_OPTIONS = Object.keys(OUTCOME_LABELS) as OutcomeType[];

export function OutcomeRecorder({ opportunityId }: { opportunityId: string }) {
  const router = useRouter();
  const [outcome, setOutcome] = useState<OutcomeType>("APPLIED");
  const [valueCaptured, setValueCaptured] = useState("");
  const [timeInvested, setTimeInvested] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    const result = await recordOutcomeAction(opportunityId, outcome, {
      valueCaptured: valueCaptured ? parseFloat(valueCaptured) : undefined,
      timeInvestedMinutes: timeInvested ? parseInt(timeInvested, 10) : undefined,
      customLabel: outcome === "CUSTOM" ? customLabel : undefined,
    });
    setMessage(result?.success ? "Outcome recorded — intelligence engine updated." : result?.error ?? "Failed");
    router.refresh();
    setLoading(false);
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Flag className="h-4 w-4 text-primary" />
          Record Outcome
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="outcome">Outcome</Label>
          <select
            id="outcome"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as OutcomeType)}
          >
            {OUTCOME_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {OUTCOME_LABELS[o]}
              </option>
            ))}
          </select>
        </div>
        {outcome === "CUSTOM" && (
          <div className="space-y-1">
            <Label htmlFor="customLabel">Custom label</Label>
            <Input id="customLabel" value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="value">Value captured ($)</Label>
            <Input id="value" type="number" value={valueCaptured} onChange={(e) => setValueCaptured(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="time">Time invested (min)</Label>
            <Input id="time" type="number" value={timeInvested} onChange={(e) => setTimeInvested(e.target.value)} />
          </div>
        </div>
        <Button size="sm" onClick={submit} disabled={loading}>
          {loading ? "Recording…" : "Record Outcome"}
        </Button>
        {message && <p className="text-sm text-muted-foreground">{message}</p>}
      </CardContent>
    </Card>
  );
}
