"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { runAutomationCycleAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

export function RunAutomationButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    await runAutomationCycleAction();
    router.refresh();
    setLoading(false);
  }

  return (
    <Button size="sm" onClick={run} disabled={loading}>
      <Play className="h-3 w-3 mr-1" />
      {loading ? "Running…" : "Run Automation Cycle"}
    </Button>
  );
}
