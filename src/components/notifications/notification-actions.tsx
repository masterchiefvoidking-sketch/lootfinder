"use client";

import {
  archiveNotificationAction,
  dismissNotificationAction,
  snoozeNotificationAction,
} from "@/app/actions";
import { Button } from "@/components/ui/button";

export function NotificationActions({ id }: { id: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        size="sm"
        variant="ghost"
        onClick={async () => {
          await snoozeNotificationAction(id, 24);
        }}
      >
        Snooze 24h
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={async () => {
          await dismissNotificationAction(id);
        }}
      >
        Dismiss
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={async () => {
          await archiveNotificationAction(id);
        }}
      >
        Archive
      </Button>
    </div>
  );
}
