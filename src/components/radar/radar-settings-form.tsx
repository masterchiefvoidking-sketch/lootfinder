"use client";

import { useTransition } from "react";
import { updateRadarSettingsAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RadarSettings } from "@/generated/prisma/client";

const DIGEST_MODES = [
  "IMMEDIATE",
  "MORNING_BRIEF",
  "EVENING_BRIEF",
  "DAILY_SUMMARY",
  "WEEKLY_SUMMARY",
  "MONTHLY_REPORT",
] as const;

const QUIET_MODES = [
  "OFF",
  "WORKING_HOURS",
  "WEEKENDS",
  "VACATION",
  "EMERGENCY_ONLY",
  "CUSTOM",
] as const;

export function RadarSettingsForm({ settings }: { settings: RadarSettings }) {
  const [pending, startTransition] = useTransition();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Notification Preferences</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startTransition(async () => {
              await updateRadarSettingsAction({
                digestMode: String(fd.get("digestMode")) as typeof settings.digestMode,
                quietHoursMode: String(fd.get("quietHoursMode")) as typeof settings.quietHoursMode,
                quietStartHour: Number(fd.get("quietStartHour")),
                quietEndHour: Number(fd.get("quietEndHour")),
                minValueThreshold: Number(fd.get("minValueThreshold")),
                emergencyOnly: fd.get("emergencyOnly") === "on",
                verifiedOnly: fd.get("verifiedOnly") === "on",
              });
            });
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Digest Mode</Label>
              <select name="digestMode" defaultValue={settings.digestMode} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm">
                {DIGEST_MODES.map((m) => (
                  <option key={m} value={m}>{m.replace(/_/g, " ")}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Quiet Hours</Label>
              <select name="quietHoursMode" defaultValue={settings.quietHoursMode} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm">
                {QUIET_MODES.map((m) => (
                  <option key={m} value={m}>{m.replace(/_/g, " ")}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Quiet Start Hour</Label>
              <input name="quietStartHour" type="number" min={0} max={23} defaultValue={settings.quietStartHour} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Quiet End Hour</Label>
              <input name="quietEndHour" type="number" min={0} max={23} defaultValue={settings.quietEndHour} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Min Value Threshold ($)</Label>
              <input name="minValueThreshold" type="number" min={0} defaultValue={settings.minValueThreshold} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="emergencyOnly" defaultChecked={settings.emergencyOnly} />
              Emergency-only during quiet hours
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="verifiedOnly" defaultChecked={settings.verifiedOnly} />
              Verified sources only
            </label>
          </div>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Saving..." : "Save Settings"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
