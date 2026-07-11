"use client";

import { useTransition } from "react";
import { scanRadarAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export function ScanRadarButton() {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() => startTransition(() => { void scanRadarAction(); })}
    >
      <RefreshCw className={`h-4 w-4 mr-1 ${pending ? "animate-spin" : ""}`} />
      {pending ? "Scanning..." : "Scan Now"}
    </Button>
  );
}
