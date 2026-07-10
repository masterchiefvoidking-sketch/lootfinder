"use client";

import { useTransition } from "react";
import { connectIntegrationAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Plug } from "lucide-react";

export function ConnectIntegrationButton({
  registryId,
  name,
}: {
  registryId: string;
  name: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await connectIntegrationAction(registryId);
        })
      }
      className="text-xs"
    >
      <Plug className="h-3 w-3 mr-1" />
      {pending ? "Connecting..." : `Connect ${name}`}
    </Button>
  );
}
