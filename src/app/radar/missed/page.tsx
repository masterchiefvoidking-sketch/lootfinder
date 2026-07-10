import Link from "next/link";
import { getMissedOpportunities } from "@/lib/services/radar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { AlertCircle, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MissedPage() {
  const missed = await getMissedOpportunities();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/radar" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Watchtower
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <AlertCircle className="h-6 w-6 text-primary" />
          Missed Opportunity Report
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Recently expired, missed deadlines, and high-value opportunities you may have overlooked.
        </p>
      </div>

      {missed.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No missed opportunities detected in the last 14 days.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {missed.map((m) => (
            <Card key={m.opportunityId}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  <Link href={`/opportunities/${m.opportunityId}`} className="hover:text-primary">
                    {m.title}
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-1">
                <p><span className="text-muted-foreground">Potential value:</span> {formatCurrency(m.potentialValue)}</p>
                <p><span className="text-muted-foreground">Why missed:</span> {m.reason}</p>
                {m.expiredAt && (
                  <p className="text-xs text-muted-foreground">Expired: {m.expiredAt.toLocaleDateString()}</p>
                )}
                {m.followUp && (
                  <p className="text-xs text-primary mt-1">Follow-up: {m.followUp}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
