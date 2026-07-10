import Link from "next/link";
import { compareDiscoveryOpportunities } from "@/lib/services/discovery";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GitCompare, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DiscoverComparePage({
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
          Select opportunities from search results or add <code className="text-primary">?ids=id1,id2</code> to compare side by side.
        </p>
        <Button asChild>
          <Link href="/discover">Back to Search</Link>
        </Button>
      </div>
    );
  }

  const comparison = await compareDiscoveryOpportunities(idList);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/discover">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <GitCompare className="h-6 w-6 text-primary" />
          Comparison Workspace
        </h1>
      </div>

      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="py-4 text-sm">{comparison.summary}</CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Side-by-Side Comparison</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="pb-2 pr-4">Dimension</th>
                {idList.map((id) => (
                  <th key={id} className="pb-2 pr-4">
                    <Link href={`/opportunities/${id}`} className="hover:text-primary text-xs">
                      {id.slice(0, 8)}…
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.dimensions.map((dim) => (
                <tr key={dim.dimension} className="border-b border-border/50">
                  <td className="py-2 pr-4 font-medium text-muted-foreground">{dim.dimension}</td>
                  {idList.map((id) => (
                    <td key={id} className="py-2 pr-4">
                      {dim.values[id]}
                      {dim.winner === id && (
                        <Badge variant="success" className="ml-1 text-[10px]">best</Badge>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
