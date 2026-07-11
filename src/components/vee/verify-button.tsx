"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { reverifyOpportunityAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export function VerifyButton({ opportunityId }: { opportunityId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => {
        startTransition(() => {
          void reverifyOpportunityAction(opportunityId).then(() => router.refresh());
        });
      }}
    >
      <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${pending ? "animate-spin" : ""}`} />
      Re-verify
    </Button>
  );
}
