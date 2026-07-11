"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { VirtualList } from "@/components/performance/virtual-list";
import type { RenderedActivityEvent } from "@/lib/timeline/types";

export function TimelineFeed({ events }: { events: RenderedActivityEvent[] }) {
  return (
    <VirtualList
      items={events}
      itemHeight={88}
      className="rounded-lg border border-border"
      emptyFallback={null}
      renderItem={(e) => (
        <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 border-b border-border/50 px-4 py-3">
          <time
            className="text-xs text-muted-foreground sm:w-28 shrink-0 pt-0.5"
            dateTime={e.createdAt.toISOString()}
          >
            {e.createdAt.toLocaleString()}
          </time>
          <div className="flex-1 space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {e.deepLink ? (
                <Link href={e.deepLink} className="font-medium hover:text-primary truncate">
                  {e.title}
                </Link>
              ) : (
                <span className="font-medium">{e.title}</span>
              )}
              <Badge variant="outline" className="text-[10px]">
                {e.category}
              </Badge>
            </div>
            {e.summary && <p className="text-sm text-muted-foreground">{e.summary}</p>}
            {e.metrics.length > 0 && (
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                {e.metrics.map((m) => (
                  <span key={m.label}>
                    {m.label}: <strong className="text-foreground">{m.value}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    />
  );
}
