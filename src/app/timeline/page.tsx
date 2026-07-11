import Link from "next/link";
import { requireAuthContext } from "@/lib/auth";
import { listTimelineEvents } from "@/lib/timeline/service";
import { renderActivityEvent } from "@/lib/timeline/render";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ux/page-header";
import { EmptyState } from "@/components/ux/empty-state";
import { FilterBar, FilterChip } from "@/components/ux/filter-bar";
import { TimelineFeed } from "@/components/performance/timeline-feed";
import { PERF_LIMITS } from "@/lib/performance";
import { Activity } from "lucide-react";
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
    limit: PERF_LIMITS.timeline.default,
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
        <CardContent className="py-4">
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
            <TimelineFeed events={rendered} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
