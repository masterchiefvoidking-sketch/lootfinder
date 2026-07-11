import Link from "next/link";
import { compareOpportunityIds } from "@/lib/services/analyst";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GitCompare, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids } = await searchParams;
  const idList = ids?.split(",").filter(Boolean) ?? [];

  if (idList.length < 2) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center space-y-4">
        <GitCompare className="h-12 w-12 mx-auto text-muted-foreground" />
        <h1 className="text-xl font-bold">Compare Opportunities</h1>
        <p className="text-muted-foreground text-sm">
          Add <code className="text-primary">?ids=id1,id2</code> to compare opportunities side by side.
        </p>
        <Button asChild>
          <Link href="/">Back to Command Center</Link>
        </Button>
      </div>
    );
  }

  const comparison = await compareOpportunityIds(idList);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <GitCompare className="h-6 w-6 text-primary" />
          Opportunity Comparison
        </h1>
      </div>

      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="py-4 space-y-2 text-sm">
          <p>{comparison.summary}</p>
          <p className="text-primary font-medium">{comparison.recommendation}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dimension Comparison</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="pb-2 pr-4">Dimension</th>
                {comparison.tradeoffs.map((t) => (
                  <th key={t.opportunityId} className="pb-2 pr-4 max-w-48">
                    <Link href={`/opportunities/${t.opportunityId}`} className="hover:text-primary line-clamp-2">
                      {t.title}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.dimensions.map((dim) => (
                <tr key={dim.dimension} className="border-b border-border/50">
                  <td className="py-2 pr-4 font-medium text-muted-foreground">{dim.dimension}</td>
                  {comparison.opportunityIds.map((id) => (
                    <td key={id} className="py-2 pr-4">
                      {dim.values[id]}
                      {dim.winner === id && (
                        <Badge variant="success" className="ml-1 text-[10px]">
                          best
                        </Badge>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {comparison.tradeoffs.map((t) => (
          <Card key={t.opportunityId}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                <Link href={`/opportunities/${t.opportunityId}`} className="hover:text-primary">
                  {t.title}
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-green-400 font-medium mb-1">Strengths</p>
                <ul className="text-muted-foreground space-y-0.5">
                  {t.strengths.map((s) => (
                    <li key={s}>+ {s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs text-orange-400 font-medium mb-1">Tradeoffs</p>
                <ul className="text-muted-foreground space-y-0.5">
                  {t.weaknesses.map((w) => (
                    <li key={w}>− {w}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
