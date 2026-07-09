"use client";

import { useRouter } from "next/navigation";
import { markAlertReadAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function MarkReadButton({ alertId }: { alertId: string }) {
  const router = useRouter();

  async function handleClick() {
    await markAlertReadAction(alertId);
    router.refresh();
  }

  return (
    <Button variant="outline" size="sm" onClick={handleClick}>
      Mark read
    </Button>
  );
}
