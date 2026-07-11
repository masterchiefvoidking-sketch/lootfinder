import Link from "next/link";
import {
  getSavedOpportunitySearches,
  seedDiscoveryData,
} from "@/lib/services/discovery";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Bookmark } from "lucide-react";
import { parseJsonArray } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SavedSearchesPage() {
  await seedDiscoveryData();
  const saved = await getSavedOpportunitySearches();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/discover">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Bookmark className="h-6 w-6 text-primary" />
          Saved Searches
        </h1>
      </div>

      {saved.length === 0 ? (
        <p className="text-muted-foreground text-sm">No saved searches yet. Search and save from the discover page.</p>
      ) : (
        <div className="space-y-3">
          {saved.map((s) => {
            const tags = parseJsonArray(s.tags);
            const qs = new URLSearchParams({ q: s.query }).toString();
            return (
              <Card key={s.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{s.name}</CardTitle>
                    <Badge variant="outline">{s.priority}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {s.query && <p className="text-muted-foreground">Query: {s.query}</p>}
                  <p className="text-xs text-muted-foreground">
                    Refresh: {s.refreshSchedule} · {s.isActive ? "Active" : "Paused"}
                  </p>
                  {tags.length > 0 && (
                    <div className="flex gap-1">
                      {tags.map((t) => (
                        <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>
                      ))}
                    </div>
                  )}
                  <Link href={`/discover?${qs}`} className="text-primary text-xs hover:underline">
                    Run search →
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
