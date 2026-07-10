import Link from "next/link";
import {
  getSearchHistory,
  exportSearchHistory,
  seedDiscoveryData,
} from "@/lib/services/discovery";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, History, Download } from "lucide-react";
import { deleteSearchHistoryAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function SearchHistoryPage() {
  await seedDiscoveryData();
  const history = await getSearchHistory(undefined, 50);
  const exportData = await exportSearchHistory();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/discover">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </Button>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <History className="h-6 w-6 text-primary" />
            Search History
          </h1>
        </div>
        <form action={deleteSearchHistoryAction}>
          <Button variant="outline" size="sm" type="submit">Clear History</Button>
        </form>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-3 text-xs text-muted-foreground">
          Export your search history as CSV. LootFinder tracks searches, views, saves, and applications to improve recommendations.
        </CardContent>
      </Card>

      <details className="text-sm">
        <summary className="cursor-pointer flex items-center gap-1 text-primary">
          <Download className="h-4 w-4" /> Export history (CSV)
        </summary>
        <pre className="mt-2 p-3 bg-muted rounded-md text-xs overflow-x-auto max-h-48">{exportData}</pre>
      </details>

      {history.length === 0 ? (
        <p className="text-muted-foreground text-sm">No search history yet.</p>
      ) : (
        <div className="space-y-2">
          {history.map((h) => (
            <div key={h.id} className="flex items-center justify-between py-2 border-b border-border/50 text-sm">
              <div>
                <span className="font-medium">{h.query || "(filter search)"}</span>
                <span className="text-muted-foreground ml-2 text-xs">
                  {h.action} · {h.resultCount} results
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                {h.createdAt.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
