"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { STATUS_LABELS, SAVED_LOOT_STATUSES } from "@/lib/constants";
import { updateStatusAction } from "@/app/actions";

interface StatusSelectProps {
  opportunityId: string;
  currentStatus: string;
}

export function StatusSelect({ opportunityId, currentStatus }: StatusSelectProps) {
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleChange(newStatus: string) {
    setStatus(newStatus);
    setLoading(true);
    await updateStatusAction(opportunityId, newStatus);
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        value={status}
        onChange={(e) => handleChange(e.target.value)}
        disabled={loading}
        className="w-48"
      >
        {SAVED_LOOT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </Select>
      {loading && <span className="text-xs text-muted-foreground">Saving...</span>}
    </div>
  );
}
