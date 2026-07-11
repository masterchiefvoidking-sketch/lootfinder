"use client";

import { useTransition } from "react";
import { runConnectorSyncAction } from "@/app/actions";
import { RefreshCw } from "lucide-react";

export function RunSyncButton({ connectorId }: { connectorId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await runConnectorSyncAction(connectorId);
        })
      }
      className="text-xs text-primary hover:underline flex items-center gap-1 disabled:opacity-50"
    >
      <RefreshCw className={`h-3 w-3 ${pending ? "animate-spin" : ""}`} />
      {pending ? "Syncing..." : "Sync now"}
    </button>
  );
}
