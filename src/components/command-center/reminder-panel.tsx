"use client";

import { useRouter } from "next/navigation";
import { createReminderAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell } from "lucide-react";

interface Reminder {
  id: string;
  title: string;
  dueAt: Date;
  isCompleted: boolean;
}

export function ReminderPanel({
  opportunityId,
  title,
  reminders,
}: {
  opportunityId: string;
  title: string;
  reminders: Reminder[];
}) {
  const router = useRouter();

  async function setReminder(preset: "tomorrow" | "threeDays" | "oneWeek") {
    await createReminderAction({ opportunityId, title: `Follow up: ${title}`, preset });
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Bell className="h-4 w-4" />
          Reminders
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setReminder("tomorrow")}>
            Tomorrow
          </Button>
          <Button size="sm" variant="outline" onClick={() => setReminder("threeDays")}>
            3 Days
          </Button>
          <Button size="sm" variant="outline" onClick={() => setReminder("oneWeek")}>
            1 Week
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Dashboard notifications enabled. Email and push architecture ready for future integration.
        </p>
        {reminders.length > 0 && (
          <ul className="space-y-1 text-sm">
            {reminders.map((r) => (
              <li key={r.id} className="flex justify-between text-muted-foreground">
                <span>{r.title}</span>
                <span>{new Date(r.dueAt).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
