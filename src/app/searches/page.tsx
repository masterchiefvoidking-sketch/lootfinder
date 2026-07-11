import Link from "next/link";
import { requireAuthContext } from "@/lib/auth";
import { listSavedSearches } from "@/lib/search";
import { seedDiscoveryData } from "@/lib/services/discovery";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ux/page-header";
import { EmptyState } from "@/components/ux/empty-state";
import { FilterBar, FilterChip } from "@/components/ux/filter-bar";
import { Bookmark, Play } from "lucide-react";
import type { SearchContext } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

const CONTEXT_LABELS: Record<SearchContext, string> = {
  OPPORTUNITY: "Opportunity",
  DISCOVERY: "Discovery",
  MARKETPLACE: "Marketplace",
  SOURCE: "Source",
  PROJECT: "Project",
  FUNDING: "Funding",
  RADAR: "Radar",
};

export default async function SearchesPage({
  searchParams,
}: {
  searchParams: Promise<{ context?: string }>;
}) {
  const ctx = await requireAuthContext();
  await seedDiscoveryData();
  const params = await searchParams;
  const contextFilter = params.context as SearchContext | undefined;

  const saved = await listSavedSearches(ctx.userId, {
    context: contextFilter,
  });

  return (
    <div className="page-container page-section max-w-4xl">
      <PageHeader
        title="Saved Searches"
        description="Save filters you use often. Run them anytime to find matching opportunities."
        icon={Bookmark}
        breadcrumbs={[
          { label: "Discover", href: "/discover" },
          { label: "Saved Searches" },
        ]}
        actions={
          <Button size="sm" asChild>
            <Link href="/discover">New search</Link>
          </Button>
        }
      />

      <FilterBar>
        <FilterChip href="/searches" label="All" active={!contextFilter} />
        {(["OPPORTUNITY", "DISCOVERY", "RADAR", "MARKETPLACE"] as const).map((c) => (
          <FilterChip
            key={c}
            href={`/searches?context=${c}`}
            label={CONTEXT_LABELS[c]}
            active={contextFilter === c}
          />
        ))}
      </FilterBar>

      {saved.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved searches yet"
          description="Save a search from Discover to quickly re-run your favorite filters and get notified when new matches appear."
          primaryAction={{ label: "Go to Discover", href: "/discover" }}
          secondaryAction={{ label: "Set up Radar", href: "/radar" }}
        />
      ) : (
        <div className="space-y-3">
          {saved.map((s) => {
            const qs = new URLSearchParams({ q: s.queryText }).toString();
            const runHref =
              s.context === "OPPORTUNITY" || s.context === "DISCOVERY"
                ? `/discover?${qs}`
                : `/searches`;
            return (
              <Card key={s.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{s.name}</CardTitle>
                    <div className="flex gap-1">
                      <Badge variant="outline">{CONTEXT_LABELS[s.context]}</Badge>
                      <Badge variant={s.isActive ? "default" : "secondary"}>
                        {s.isActive ? "Active" : "Paused"}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {s.queryText && <p className="text-muted-foreground">Query: {s.queryText}</p>}
                  <p className="text-xs text-muted-foreground">
                    Notifications: {s.notificationMode}
                    {s.lastExecutedAt && <> · Last run: {s.lastExecutedAt.toLocaleDateString()}</>}
                    {s.lastResultCount != null && <> · {s.lastResultCount} results</>}
                  </p>
                  {s.migrationWarning && (
                    <p className="text-xs text-amber-400">Review required: {s.migrationWarning}</p>
                  )}
                  <Link
                    href={runHref}
                    className="text-primary text-xs hover:underline inline-flex items-center gap-1 min-h-[32px]"
                  >
                    <Play className="h-3 w-3" />
                    Run search
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
