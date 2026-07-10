import Link from "next/link";
import { compareListingIds } from "@/lib/services/marketplace";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { DEAL_RATING_LABELS } from "@/lib/marketplace";
import type { DealRating } from "@/generated/prisma/client";
import { CompareSelector } from "@/components/marketplace/compare-selector";
import { ArrowLeft, GitCompare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids: idsParam } = await searchParams;
  const ids = idsParam?.split(",").filter(Boolean) ?? [];

  const comparison = ids.length >= 2 ? await compareListingIds(ids) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <Link href="/marketplace" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <GitCompare className="h-6 w-6 text-primary" />
          Compare Listings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Compare tradeoffs across price, value, distance, and confidence — no single &quot;best&quot; pick declared.
        </p>
      </div>

      <CompareSelector selectedIds={ids} />

      {comparison && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="pb-2 pr-4">Listing</th>
                      <th className="pb-2 pr-4 text-right">Price</th>
                      <th className="pb-2 pr-4 text-right">Est. Value</th>
                      <th className="pb-2 pr-4 text-right">Total Cost</th>
                      <th className="pb-2 pr-4 text-right">Distance</th>
                      <th className="pb-2 text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparison.items.map((item) => (
                      <tr key={item.id} className="border-b border-border/50">
                        <td className="py-2 pr-4">
                          <Link href={`/marketplace/${item.id}`} className="hover:text-primary">{item.title}</Link>
                        </td>
                        <td className="py-2 pr-4 text-right">{formatCurrency(item.price)}</td>
                        <td className="py-2 pr-4 text-right">{formatCurrency(item.estimatedValue)}</td>
                        <td className="py-2 pr-4 text-right">{formatCurrency(item.estimatedTotalCost)}</td>
                        <td className="py-2 pr-4 text-right">{item.distanceMiles != null ? `${Math.round(item.distanceMiles)} mi` : "—"}</td>
                        <td className="py-2 text-right">{DEAL_RATING_LABELS[item.dealRating as DealRating]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tradeoff Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {comparison.insights.map((insight, i) => (
                  <li key={i} className="text-muted-foreground">{insight}</li>
                ))}
              </ul>
              {comparison.items.map((item) => (
                <div key={item.id} className="mt-4 pt-4 border-t border-border">
                  <p className="font-medium text-sm mb-1">{item.title}</p>
                  <ul className="text-xs text-muted-foreground space-y-0.5">
                    {item.tradeoffs.map((t) => <li key={t}>• {t}</li>)}
                  </ul>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}

      {ids.length < 2 && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Select at least two listings to compare. Add <code className="text-xs">?ids=id1,id2</code> to the URL or use the selector above.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
