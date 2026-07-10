import Link from "next/link";
import { getSavedSearches } from "@/lib/services/import-queue";
import { SavedSearchForm } from "@/components/sources/saved-search-form";
import { MarkCheckedButton } from "@/components/sources/mark-checked-button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ExternalLink, Bell } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SavedSearchesPage() {
  const searches = await getSavedSearches();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/sources"><ArrowLeft className="h-4 w-4" /> Sources</Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold">Saved Search Tracker</h1>
        <p className="text-sm text-muted-foreground">
          Store saved search URLs from GovDeals, grant portals, or deal pages. Check them manually — no bots.
        </p>
      </div>

      <SavedSearchForm />

      {searches.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No saved searches yet. Add auction or portal URLs you want to check regularly.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {searches.map((search) => (
            <Card key={search.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{search.name}</CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <a href={search.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1 text-xs">
                        <ExternalLink className="h-3 w-3" /> {search.url}
                      </a>
                    </CardDescription>
                  </div>
                  <Badge variant="outline">Manual check</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {search.reminderNotes && (
                  <p className="flex items-center gap-1 text-amber-400 text-xs">
                    <Bell className="h-3 w-3" /> {search.reminderNotes}
                  </p>
                )}
                {search.notes && <p className="text-muted-foreground">{search.notes}</p>}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-muted-foreground">
                    Last checked: {search.lastCheckedAt ? new Date(search.lastCheckedAt).toLocaleDateString() : "Never"}
                  </span>
                  <div className="flex gap-2">
                    <MarkCheckedButton searchId={search.id} />
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/sources/url?prefill=${encodeURIComponent(search.url)}`}>Capture find →</Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
