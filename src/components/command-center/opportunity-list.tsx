"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Compass, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { EmptyState } from "@/components/ux/empty-state";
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
  basePath?: string;
}

export function OpportunityList({ items, showBatch = true, basePath = "/" }: OpportunityListProps) {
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
      <EmptyState
        icon={Compass}
        title="No opportunities here yet"
        description="Try adjusting your filters, or discover new grants and deals to add to your pipeline."
        primaryAction={{ label: "Discover opportunities", href: "/discover" }}
        secondaryAction={{ label: "Add manually", href: "/opportunities/new" }}
      />
    );
  }

  return (
    <div className="space-y-4">
      {showBatch && selected.size > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3"
          role="status"
          aria-live="polite"
        >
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
          <Button size="sm" variant="ghost" disabled={loading} onClick={() => setSelected(new Set())}>
            Clear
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
                aria-label={`Select ${String((opp as { title?: string }).title ?? "opportunity")}`}
              />
            )}
            <div className={showBatch ? "pl-6" : ""}>
              <OpportunityCard opportunity={opp as never} profileMatch={opp.profileMatch} />
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground text-center">
        <Link href="/discover" className="text-primary hover:underline inline-flex items-center gap-1">
          <Plus className="h-3 w-3" />
          Find more opportunities
        </Link>
      </p>
    </div>
  );
}
