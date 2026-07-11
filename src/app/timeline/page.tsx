import Link from "next/link";
import { requireAuthContext } from "@/lib/auth";
import { listTimelineEvents } from "@/lib/timeline/service";
import { renderActivityEvent } from "@/lib/timeline/render";
import { EVENT_CATALOG } from "@/lib/timeline/catalog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, ArrowLeft } from "lucide-react";
import type { ActivityEventCategory } from "@/lib/timeline/types";

export const dynamic = "force-dynamic";

const CATEGORIES: Array<ActivityEventCategory | "all"> = [
  "all",
  "DISCOVERY",
  "SEARCH",
  "FUNDING",
  "PROJECTS",
  "DOCUMENTS",
  "MARKETPLACE",
  "AUTOMATION",
  "VERIFICATION",
  "SECURITY",
  "CONNECTOR",
  "FINANCIAL",
  "RADAR",
  "NOTIFICATION",
  "AI",
  "SYSTEM",
];

export default async function ActivityTimelinePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const ctx = await requireAuthContext();
  const params = await searchParams;
  const category = params.category as ActivityEventCategory | "all" | undefined;
  const q = params.q?.trim();

  const { items } = await listTimelineEvents(ctx.userId, {
    limit: 100,
    filters: {
      ...(category && category !== "all" ? { category } : {}),
      ...(q ? { q } : {}),
    },
  });

  const rendered = items.map((event) => {
    const metaRow = event as typeof event & { metadata?: Record<string, unknown> };
    return renderActivityEvent(event, metaRow.metadata);
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Activity className="h-6 w-6 text-primary" />
          Activity Timeline
        </h1>
      </div>

      <p className="text-sm text-muted-foreground max-w-3xl">
        Canonical activity platform — all modules publish through one event bus.
        {EVENT_CATALOG.length} registered event types across {CATEGORIES.length - 1} categories.
      </p>

      <form className="flex flex-wrap gap-2 items-center">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search activity…"
          className="rounded-md border border-border bg-background px-3 py-1.5 text-sm min-w-[200px]"
        />
        <Button type="submit" size="sm" variant="secondary">
          Search
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat}
            href={
              cat === "all"
                ? q
                  ? `/timeline?q=${encodeURIComponent(q)}`
                  : "/timeline"
                : `/timeline?category=${cat}${q ? `&q=${encodeURIComponent(q)}` : ""}`
            }
            className={`rounded-md px-3 py-1 text-xs ${
              (category ?? "all") === cat
                ? "bg-primary/10 text-primary font-medium"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat === "all" ? "All" : cat.replace(/_/g, " ")}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="py-4 space-y-4">
          {rendered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
          ) : (
            rendered.map((e) => (
              <div key={e.id} className="flex items-start gap-4 border-b border-border/50 pb-3 last:border-0">
                <span className="text-xs text-muted-foreground w-28 shrink-0 pt-0.5">
                  {e.createdAt.toLocaleString()}
                </span>
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {e.deepLink ? (
                      <Link href={e.deepLink} className="font-medium hover:text-primary">
                        {e.title}
                      </Link>
                    ) : (
                      <span className="font-medium">{e.title}</span>
                    )}
                    <Badge variant="outline" className="text-[10px]">
                      {e.category}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {e.severity}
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
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
