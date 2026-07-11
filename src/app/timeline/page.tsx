import Link from "next/link";
import { requireAuthContext } from "@/lib/auth";
import { listTimelineEvents } from "@/lib/timeline/service";
import { renderActivityEvent } from "@/lib/timeline/render";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ux/page-header";
import { EmptyState } from "@/components/ux/empty-state";
import { FilterBar, FilterChip } from "@/components/ux/filter-bar";
import { Activity, Compass } from "lucide-react";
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
  "CONNECTOR",
  "RADAR",
  "NOTIFICATION",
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

  const rendered = items.map((event) => renderActivityEvent(event, {}));

  return (
    <div className="page-container page-section max-w-5xl">
      <PageHeader
        title="Activity Timeline"
        description="Everything that happens in LootFinder — opportunities, funding, connectors, and more — in one chronological feed."
        icon={Activity}
        breadcrumbs={[{ label: "Command Center", href: "/" }, { label: "Activity" }]}
      />

      <form className="flex flex-wrap gap-2 items-center" role="search">
        <Input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search activity…"
          className="min-w-[200px] max-w-sm flex-1"
          aria-label="Search activity"
        />
        {category && category !== "all" && (
          <input type="hidden" name="category" value={category} />
        )}
        <Button type="submit" size="sm" variant="secondary">
          Search
        </Button>
        {(q || (category && category !== "all")) && (
          <Button type="button" size="sm" variant="ghost" asChild>
            <Link href="/timeline">Clear filters</Link>
          </Button>
        )}
      </form>

      <FilterBar>
        {CATEGORIES.map((cat) => (
          <FilterChip
            key={cat}
            href={
              cat === "all"
                ? q
                  ? `/timeline?q=${encodeURIComponent(q)}`
                  : "/timeline"
                : `/timeline?category=${cat}${q ? `&q=${encodeURIComponent(q)}` : ""}`
            }
            label={cat === "all" ? "All" : cat.replace(/_/g, " ")}
            active={(category ?? "all") === cat}
          />
        ))}
      </FilterBar>

      <Card>
        <CardContent className="py-4 space-y-4">
          {rendered.length === 0 ? (
            <EmptyState
              icon={Activity}
              title={q || category ? "No matching activity" : "No activity yet"}
              description={
                q || category
                  ? "Try clearing your filters or broadening your search."
                  : "As you discover opportunities, run connectors, and update projects, your activity will appear here."
              }
              primaryAction={{ label: "Discover opportunities", href: "/discover" }}
              secondaryAction={{ label: "View Command Center", href: "/" }}
            />
          ) : (
            rendered.map((e) => (
              <div
                key={e.id}
                className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 border-b border-border/50 pb-3 last:border-0"
              >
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
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
