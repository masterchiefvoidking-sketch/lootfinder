"use client";

import { useRouter } from "next/navigation";
import { markNotificationReadAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function MarkNotificationReadButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={async () => {
        await markNotificationReadAction(id);
        router.refresh();
      }}
    >
      Mark read
    </Button>
  );
}
