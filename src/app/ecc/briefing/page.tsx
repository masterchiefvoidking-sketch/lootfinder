import Link from "next/link";
import { buildDailyBriefing, buildWeeklyReport } from "@/lib/services/ecc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { summarizeBrief } from "@/lib/ecc";
import { Activity, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

const PRIORITY_VARIANT: Record<string, "danger" | "secondary" | "success" | "outline"> = {
  CRITICAL: "danger",
  HIGH: "danger",
  MEDIUM: "secondary",
  LOW: "outline",
  INFORMATIONAL: "outline",
};

export default async function BriefingPage() {
  const [daily, weekly] = await Promise.all([buildDailyBriefing(), buildWeeklyReport()]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Command Center
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Activity className="h-6 w-6 text-primary" />
          Executive Briefings
        </h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{daily.title}</CardTitle>
          <p className="text-sm text-muted-foreground">{summarizeBrief(daily)}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Est. Potential Value</p>
              <p className="text-lg font-semibold">{formatCurrency(daily.estimatedPotentialValue)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Est. Time Required</p>
              <p className="text-lg font-semibold">{Math.round(daily.estimatedTimeRequired / 60)}h</p>
            </div>
          </div>
          <div className="space-y-3">
            {daily.items.map((item, i) => (
              <div key={i} className="border-b border-border/50 pb-3 last:border-0">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={PRIORITY_VARIANT[item.priority] ?? "outline"} className="text-[10px]">
                    {item.priority}
                  </Badge>
                  <span className="text-xs text-muted-foreground uppercase">{item.type.replace(/_/g, " ")}</span>
                </div>
                {item.href ? (
                  <Link href={item.href} className="font-medium hover:text-primary">{item.title}</Link>
                ) : (
                  <p className="font-medium">{item.title}</p>
                )}
                <p className="text-sm text-muted-foreground mt-0.5">{item.reason}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{weekly.title}</CardTitle>
          <p className="text-sm text-muted-foreground">{weekly.period}</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <Metric label="New Opportunities" value={weekly.newOpportunities} />
            <Metric label="Submitted" value={weekly.applicationsSubmitted} />
            <Metric label="Approved" value={weekly.applicationsApproved} />
            <Metric label="Denied" value={weekly.applicationsDenied} />
            <Metric label="Money Saved" value={formatCurrency(weekly.moneySaved)} />
            <Metric label="Money Earned" value={formatCurrency(weekly.moneyEarned)} />
            <Metric label="Projects Advanced" value={weekly.projectsAdvanced} />
            <Metric label="Automation Events" value={weekly.automationActivity} />
          </div>
          {weekly.topSources.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-medium mb-2">Top Sources</p>
              {weekly.topSources.map((s) => (
                <p key={s.name} className="text-sm text-muted-foreground">{s.name}: {s.count}</p>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
