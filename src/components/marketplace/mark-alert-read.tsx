"use client";

import { useRouter } from "next/navigation";
import { markPriceAlertReadAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function MarkAlertReadButton({ alertId }: { alertId: string }) {
  const router = useRouter();

  async function handleRead() {
    await markPriceAlertReadAction(alertId);
    router.refresh();
  }

  return (
    <Button size="sm" variant="ghost" onClick={handleRead}>
      Mark read
    </Button>
  );
}
