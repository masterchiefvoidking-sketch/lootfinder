import Link from "next/link";
import { getExecutiveTimeline } from "@/lib/services/ecc";
import { filterTimeline } from "@/lib/ecc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  "all",
  "application",
  "project",
  "marketplace",
  "funding",
  "document",
  "reminder",
  "automation",
  "financial",
] as const;

export default async function TimelinePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const category = (params.category ?? "all") as (typeof CATEGORIES)[number];
  const allEvents = await getExecutiveTimeline(200);
  const events = filterTimeline(allEvents, category);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Command Center
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Calendar className="h-6 w-6 text-primary" />
          Executive Timeline
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat}
            href={cat === "all" ? "/ecc/timeline" : `/ecc/timeline?category=${cat}`}
            className={`rounded-md px-3 py-1 text-xs capitalize ${
              category === cat
                ? "bg-primary/10 text-primary font-medium"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="py-4 space-y-4">
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No events in this category</p>
          ) : (
            events.map((e) => (
              <div key={e.id} className="flex items-start gap-4 border-b border-border/50 pb-3 last:border-0">
                <span className="text-xs text-muted-foreground w-24 shrink-0 pt-0.5">
                  {e.date.toLocaleDateString()}
                </span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {e.href ? (
                      <Link href={e.href} className="font-medium hover:text-primary">{e.title}</Link>
                    ) : (
                      <span className="font-medium">{e.title}</span>
                    )}
                    <Badge variant="outline" className="text-[10px]">{e.category}</Badge>
                  </div>
                  {e.description && (
                    <p className="text-sm text-muted-foreground mt-0.5">{e.description}</p>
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
