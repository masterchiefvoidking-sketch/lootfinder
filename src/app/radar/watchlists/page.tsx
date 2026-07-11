import Link from "next/link";
import { getWatchlists } from "@/lib/services/radar";
import { CreateWatchlistForm } from "@/components/radar/create-watchlist-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Eye, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function WatchlistsPage() {
  const watchlists = await getWatchlists();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/radar" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Watchtower
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Eye className="h-6 w-6 text-primary" />
          Watchlists
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Unlimited watchlists for categories you care about. Radar monitors these continuously.
        </p>
      </div>

      <CreateWatchlistForm />

      <div className="grid gap-4 md:grid-cols-2">
        {watchlists.map((wl) => (
          <Card key={wl.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{wl.name}</CardTitle>
                <Badge variant={wl.isActive ? "success" : "secondary"}>
                  {wl.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              {wl.category && (
                <Badge variant="outline" className="text-[10px] w-fit">{wl.category}</Badge>
              )}
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p className="text-muted-foreground">{wl.description || "No description"}</p>
              <p className="text-xs">
                {wl._count.items} items · {wl._count.events} alerts
              </p>
              {wl.lastCheckedAt && (
                <p className="text-xs text-muted-foreground">
                  Last checked: {wl.lastCheckedAt.toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
