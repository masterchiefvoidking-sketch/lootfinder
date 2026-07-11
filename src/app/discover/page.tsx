import Link from "next/link";
import { Suspense } from "react";
import {
  getDiscoveryDashboard,
  discoverySearch,
  parseDiscoveryFilters,
  seedDiscoveryData,
} from "@/lib/services/discovery";
import { DiscoverySearchBar } from "@/components/discovery/discovery-search-bar";
import { DiscoveryFilters } from "@/components/discovery/discovery-filters";
import { DiscoveryResultCard } from "@/components/discovery/discovery-result-card";
import { SavedSearchForm } from "@/components/discovery/saved-search-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DISCOVERY_DISCLAIMER } from "@/lib/discovery/types";
import { PageHeader } from "@/components/ux/page-header";
import { EmptyState } from "@/components/ux/empty-state";
import { Search, TrendingUp, Bookmark, History, BarChart3, Layers } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await seedDiscoveryData();
  const params = await searchParams;
  const filters = parseDiscoveryFilters(params);
  const hasQuery = Boolean(filters.q || Object.keys(params).some((k) => k !== "page" && params[k]));

  const [dashboard, searchResults] = await Promise.all([
    getDiscoveryDashboard(),
    hasQuery ? discoverySearch(filters) : null,
  ]);

  return (
    <div className="page-container page-section">
      <PageHeader
        title="Discover"
        description={`Find grants, rebates, loans, and deals from approved sources. ${DISCOVERY_DISCLAIMER}`}
        icon={Search}
        breadcrumbs={[{ label: "Command Center", href: "/" }, { label: "Discover" }]}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Search} title="Indexed Opportunities" value={String(dashboard.totalOpportunities)} />
        <MetricCard icon={TrendingUp} title="Total Searches" value={String(dashboard.totalSearches)} />
        <MetricCard icon={BarChart3} title="Success Rate" value={`${dashboard.successRate}%`} />
        <MetricCard icon={Bookmark} title="Saved Searches" value={String(dashboard.savedSearches.length)} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/searches" className="text-primary hover:underline flex items-center gap-1">
          <Bookmark className="h-3.5 w-3.5" /> Saved Searches
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/discover/history" className="text-primary hover:underline flex items-center gap-1">
          <History className="h-3.5 w-3.5" /> Search History
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/discover/compare" className="text-primary hover:underline flex items-center gap-1">
          <Layers className="h-3.5 w-3.5" /> Compare
        </Link>
      </div>

      <Suspense fallback={<div className="h-20 animate-pulse bg-muted rounded-lg" />}>
        <DiscoverySearchBar
          suggestions={dashboard.popularSuggestions}
          recentQueries={dashboard.recentQueries}
        />
      </Suspense>

      <Suspense fallback={null}>
        <DiscoveryFilters />
      </Suspense>

      {hasQuery && searchResults && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm text-muted-foreground">
              {searchResults.total} results in {searchResults.durationMs}ms
              {searchResults.semanticExpansion?.expandedTerms.length ? (
                <span className="ml-2 text-primary">
                  · {searchResults.semanticExpansion.explanation}
                </span>
              ) : null}
            </p>
            <SavedSearchForm query={filters.q} filters={filters as Record<string, unknown>} />
          </div>
          {searchResults.items.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No results found"
              description="Try different keywords, remove filters, or browse curated collections below."
              primaryAction={{ label: "Clear search", href: "/discover" }}
              secondaryAction={{ label: "Add opportunity", href: "/opportunities/new" }}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {searchResults.items.map((item) => (
                <DiscoveryResultCard
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  summary={item.summary}
                  category={item.category}
                  estimatedValue={item.estimatedValue}
                  lootScore={item.lootScore}
                  matchScore={item.matchScore}
                  deadline={item.deadline}
                  locationLimits={item.locationLimits}
                  ranking={item.ranking}
                />
              ))}
            </div>
          )}
          {searchResults.totalPages > 1 && (
            <div className="flex justify-center gap-2">
              {Array.from({ length: Math.min(searchResults.totalPages, 5) }, (_, i) => i + 1).map((p) => (
                <Button key={p} variant={p === searchResults.page ? "default" : "outline"} size="sm" asChild>
                  <Link href={`/discover?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k,v]) => [k, String(v)])), page: String(p) }).toString()}`}>
                    {p}
                  </Link>
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {!hasQuery && (
        <>
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Curated Collections</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {dashboard.collections.map((col) => (
                <Link key={col.slug} href={`/discover/collections/${col.slug}`}>
                  <Card className="hover:border-primary/40 transition-colors h-full">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">{col.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-muted-foreground line-clamp-2">{col.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>

          {dashboard.feedSections.map((section) => (
            <section key={section.feedType} className="space-y-3">
              <div>
                <h2 className="text-lg font-semibold">{section.title}</h2>
                <p className="text-xs text-muted-foreground">{section.reason}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {section.opportunityIds.map((id) => (
                  <Link key={id} href={`/opportunities/${id}`}>
                    <Badge variant="outline" className="hover:bg-primary/10 cursor-pointer">
                      View opportunity →
                    </Badge>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4 flex items-center gap-3">
        <Icon className="h-5 w-5 text-primary shrink-0" />
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
