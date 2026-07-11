import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventDiff } from "@/lib/services/radar";
import { generateDeltaReport } from "@/lib/radar/diff";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DiffViewer } from "@/components/radar/diff-viewer";
import { ArrowLeft, GitCompare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DiffPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let event;
  try {
    event = await getEventDiff(id);
  } catch {
    notFound();
  }

  const deltas = event.diffs.map((d) =>
    generateDeltaReport({
      changeType: event.changeType,
      severity: event.severity,
      field: d.field,
      label: d.label,
      beforeValue: d.beforeValue,
      afterValue: d.afterValue,
      changeAmount: d.changeAmount ?? undefined,
      impact: d.impact,
      recommendation: event.recommendation,
    }),
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/radar/alerts" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Alerts
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <GitCompare className="h-6 w-6 text-primary" />
          Opportunity Diff
        </h1>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={event.severity === "CRITICAL" ? "danger" : "secondary"}>{event.severity}</Badge>
            <Badge variant="outline">{event.changeType.replace(/_/g, " ")}</Badge>
          </div>
          <CardTitle className="text-base">{event.title}</CardTitle>
          <p className="text-sm text-muted-foreground">{event.impact}</p>
        </CardHeader>
        <CardContent>
          <p className="text-sm font-medium text-primary mb-4">{event.recommendation}</p>
          {event.opportunity && (
            <Link href={`/opportunities/${event.opportunity.id}`} className="text-sm text-primary hover:underline">
              View full opportunity →
            </Link>
          )}
        </CardContent>
      </Card>

      <DiffViewer deltas={deltas} />
    </div>
  );
}
