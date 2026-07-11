import Link from "next/link";
import { executiveSearch } from "@/lib/services/ecc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ExecutiveSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const results = query ? await executiveSearch(query) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Command Center
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Search className="h-6 w-6 text-primary" />
          Executive Search
        </h1>
      </div>

      <form action="/ecc/search" method="GET" className="flex gap-2">
        <input
          name="q"
          type="search"
          defaultValue={query}
          placeholder="Search projects, documents, applications, opportunities..."
          className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Search
        </button>
      </form>

      {query && (
        <p className="text-sm text-muted-foreground">
          {results.length} result{results.length !== 1 ? "s" : ""} for &ldquo;{query}&rdquo;
        </p>
      )}

      <div className="space-y-2">
        {results.map((r) => (
          <Card key={`${r.type}-${r.id}`}>
            <CardContent className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] capitalize">{r.type}</Badge>
                  <Link href={r.href} className="font-medium hover:text-primary">{r.title}</Link>
                </div>
                {r.subtitle && (
                  <p className="text-xs text-muted-foreground mt-0.5">{r.subtitle}</p>
                )}
              </div>
              <Link href={r.href} className="text-xs text-primary hover:underline shrink-0">
                Open →
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
