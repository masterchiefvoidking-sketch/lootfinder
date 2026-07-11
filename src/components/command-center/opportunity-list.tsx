"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import {
  batchArchiveAction,
  batchRescoreAction,
  batchReminderAction,
  batchStageAction,
} from "@/app/actions";
import type { ProfileMatchResult } from "@/lib/matching";

type ListItem = {
  id: string;
  profileMatch?: ProfileMatchResult;
} & Record<string, unknown>;

interface OpportunityListProps {
  items: ListItem[];
  showBatch?: boolean;
}

export function OpportunityList({ items, showBatch = true }: OpportunityListProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function runBatch(action: (ids: string[]) => Promise<unknown>) {
    if (!selected.size) return;
    setLoading(true);
    await action([...selected]);
    setSelected(new Set());
    router.refresh();
    setLoading(false);
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        No opportunities match your filters.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showBatch && selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Button size="sm" variant="outline" disabled={loading} onClick={() => runBatch(batchArchiveAction)}>
            Archive
          </Button>
          <Button size="sm" variant="outline" disabled={loading} onClick={() => runBatch(batchRescoreAction)}>
            Re-score
          </Button>
          <Button size="sm" variant="outline" disabled={loading} onClick={() => runBatch(batchReminderAction)}>
            Remind in 3 days
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => runBatch((ids) => batchStageAction(ids, "INTERESTED"))}
          >
            Mark Interested
          </Button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((opp) => (
          <div key={opp.id} className="relative">
            {showBatch && (
              <input
                type="checkbox"
                checked={selected.has(opp.id)}
                onChange={() => toggle(opp.id)}
                className="absolute top-3 left-3 z-10 h-4 w-4 rounded border-border"
              />
            )}
            <div className={showBatch ? "pl-6" : ""}>
              <OpportunityCard opportunity={opp as never} profileMatch={opp.profileMatch} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
