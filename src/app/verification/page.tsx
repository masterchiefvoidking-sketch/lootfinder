import Link from "next/link";
import { getVerificationDashboard } from "@/lib/services/vee";
import { VerificationBadge } from "@/components/vee/verification-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle, Clock, MessageSquare, CheckCircle2, HelpCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function VerificationPage() {
  const dashboard = await getVerificationDashboard();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6 text-primary" />
          Verification & Evidence
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
          Can you trust this opportunity? {dashboard.disclaimer}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <MetricCard icon={CheckCircle2} label="Verified" value={String(dashboard.stats.totalVerified)} />
        <MetricCard icon={HelpCircle} label="Pending" value={String(dashboard.stats.pendingVerification)} accent />
        <MetricCard icon={AlertTriangle} label="Conflicts" value={String(dashboard.stats.conflictsDetected)} />
        <MetricCard icon={Clock} label="Stale" value={String(dashboard.stats.staleOpportunities)} />
        <MetricCard icon={MessageSquare} label="Feedback Queue" value={String(dashboard.stats.pendingFeedback)} />
        <MetricCard icon={Shield} label="Avg Confidence" value={`${dashboard.stats.avgConfidence}%`} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/verification/feedback" className="text-primary hover:underline">
          Review Feedback Queue →
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Recently Verified</h2>
          {dashboard.recentlyVerified.length === 0 ? (
            <p className="text-sm text-muted-foreground">No verified opportunities yet.</p>
          ) : (
            <div className="space-y-2">
              {dashboard.recentlyVerified.map((item) => (
                <Card key={item.id}>
                  <CardContent className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <Link href={`/opportunities/${item.opportunityId}`} className="font-medium hover:text-primary text-sm">
                        {item.title}
                      </Link>
                      <div className="flex items-center gap-2 mt-1">
                        <VerificationBadge status={item.badgeStatus} showIcon={false} className="text-[10px]" />
                        <span className="text-xs text-muted-foreground">{item.confidenceScore}% confidence</span>
                      </div>
                    </div>
                    {item.lastVerifiedAt && (
                      <span className="text-xs text-muted-foreground shrink-0">
                        {item.lastVerifiedAt.toLocaleDateString()}
                      </span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-400" />
            Open Conflicts
          </h2>
          {dashboard.openConflicts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No unresolved conflicts.</p>
          ) : (
            <div className="space-y-2">
              {dashboard.openConflicts.map((c) => (
                <Card key={c.id} className="border-yellow-500/30">
                  <CardContent className="py-3 text-sm">
                    <Link href={`/opportunities/${c.opportunityId}`} className="font-medium hover:text-primary">
                      {c.opportunityTitle}
                    </Link>
                    <p className="text-muted-foreground mt-1">{c.label}</p>
                    <div className="flex gap-4 mt-2">
                      <Badge variant="outline">{c.sourceAValue}</Badge>
                      <span className="text-muted-foreground">vs</span>
                      <Badge variant="outline">{c.sourceBValue}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card className={accent ? "border-primary/30" : undefined}>
      <CardContent className="py-3 px-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
          <Icon className="h-3.5 w-3.5" />
          {label}
        </div>
        <p className={`text-xl font-bold ${accent ? "text-primary" : ""}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
