"use client";

import { markNotificationReadAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function MarkNotificationReadButton({ id }: { id: string }) {
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={async () => {
        await markNotificationReadAction(id);
      }}
    >
      Mark read
    </Button>
  );
}
