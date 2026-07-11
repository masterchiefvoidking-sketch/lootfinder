import Link from "next/link";
import { getDecisionQueue } from "@/lib/services/ecc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ListChecks, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DecisionsPage() {
  const decisions = await getDecisionQueue();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Command Center
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ListChecks className="h-6 w-6 text-primary" />
          Decision Queue
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          No irreversible action occurs without your explicit approval.
        </p>
      </div>

      {decisions.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No pending decisions.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {decisions.map((d) => (
            <Card key={d.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Badge variant={d.priority === "CRITICAL" || d.priority === "HIGH" ? "danger" : "secondary"}>
                    {d.priority}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">{d.actionType}</Badge>
                </div>
                <CardTitle className="text-base">{d.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{d.description}</p>
                {d.relatedId && (
                  <Link
                    href={d.relatedType === "opportunity" ? `/opportunities/${d.relatedId}` : "/"}
                    className="text-xs text-primary hover:underline mt-2 inline-block"
                  >
                    Review related item →
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
