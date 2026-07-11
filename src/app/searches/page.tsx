import Link from "next/link";
import { requireAuthContext } from "@/lib/auth";
import { listSavedSearches } from "@/lib/search";
import { seedDiscoveryData } from "@/lib/services/discovery";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Bookmark, Play } from "lucide-react";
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
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/discover">
            <ArrowLeft className="h-4 w-4" />
            Discover
          </Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Bookmark className="h-6 w-6 text-primary" />
          Saved Searches
        </h1>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/searches" className={!contextFilter ? "font-semibold" : "text-primary hover:underline"}>
          All
        </Link>
        {(["OPPORTUNITY", "DISCOVERY", "RADAR", "MARKETPLACE"] as const).map((c) => (
          <Link
            key={c}
            href={`/searches?context=${c}`}
            className={contextFilter === c ? "font-semibold" : "text-primary hover:underline"}
          >
            {CONTEXT_LABELS[c]}
          </Link>
        ))}
      </div>

      {saved.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No saved searches yet. Save filters from Discover or link criteria from Radar.
        </p>
      ) : (
        <div className="space-y-3">
          {saved.map((s) => {
            const qs = new URLSearchParams({ q: s.queryText }).toString();
            const runHref = s.context === "OPPORTUNITY" || s.context === "DISCOVERY"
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
                    {s.lastExecutedAt && (
                      <> · Last run: {s.lastExecutedAt.toLocaleDateString()}</>
                    )}
                    {s.lastResultCount != null && (
                      <> · {s.lastResultCount} results</>
                    )}
                  </p>
                  {s.migrationWarning && (
                    <p className="text-xs text-amber-600">Review required: {s.migrationWarning}</p>
                  )}
                  <Link href={runHref} className="text-primary text-xs hover:underline inline-flex items-center gap-1">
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
