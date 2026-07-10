"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateAutomationSettingsAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ReminderSettingsForm({
  settings,
}: {
  settings: {
    automationEnabled: boolean;
    deadlineReminderDays: number[];
    notificationCooldownMin: number;
    suppressDuplicates: boolean;
  };
}) {
  const router = useRouter();
  const [days, setDays] = useState(settings.deadlineReminderDays.join(", "));
  const [enabled, setEnabled] = useState(settings.automationEnabled);
  const [cooldown, setCooldown] = useState(String(settings.notificationCooldownMin));
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    const parsed = days.split(",").map((d) => parseInt(d.trim(), 10)).filter((n) => !isNaN(n));
    await updateAutomationSettingsAction({
      automationEnabled: enabled,
      deadlineReminderDays: parsed.length ? parsed : [7, 3, 1, 0],
      notificationCooldownMin: parseInt(cooldown, 10) || 60,
    });
    setMessage("Settings saved");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Automation & Reminder Preferences</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          Enable automation engine
        </label>

        <div className="space-y-1">
          <label className="font-medium">Deadline reminder days (comma-separated)</label>
          <input
            className="w-full rounded-md border border-border bg-background px-3 py-2"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            placeholder="7, 3, 1, 0"
          />
          <p className="text-xs text-muted-foreground">Days before deadline to create automated reminders</p>
        </div>

        <div className="space-y-1">
          <label className="font-medium">Notification cooldown (minutes)</label>
          <input
            className="w-full rounded-md border border-border bg-background px-3 py-2"
            type="number"
            value={cooldown}
            onChange={(e) => setCooldown(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Minimum time between duplicate notifications</p>
        </div>

        <Button size="sm" onClick={save}>Save Settings</Button>
        {message && <p className="text-muted-foreground">{message}</p>}
      </CardContent>
    </Card>
  );
}
