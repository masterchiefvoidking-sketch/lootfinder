"use client";

import { useTransition } from "react";
import { revokeIntegrationAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Unplug } from "lucide-react";

export function RevokeConnectorButton({
  connectorId,
  name,
}: {
  connectorId: string;
  name: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Revoke all permissions for ${name}? This cannot be undone.`)) return;
        startTransition(async () => {
          await revokeIntegrationAction(connectorId);
        });
      }}
      className="text-xs text-red-400 hover:text-red-300"
    >
      <Unplug className="h-3 w-3 mr-1" />
      {pending ? "Revoking..." : "Revoke"}
    </Button>
  );
}
