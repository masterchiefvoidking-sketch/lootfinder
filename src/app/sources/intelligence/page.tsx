import type { ComponentType } from "react";
import Link from "next/link";
import {
  getSourceIntelligenceDashboard,
  seedSourceIntelligenceForExisting,
} from "@/lib/services/source-intelligence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { REPUTATION_LABELS, CATEGORY_LABELS } from "@/lib/source-intelligence";
import { Database, TrendingUp, Shield, AlertTriangle, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SourceIntelligencePage() {
  await seedSourceIntelligenceForExisting();
  const dashboard = await getSourceIntelligenceDashboard();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Database className="h-6 w-6 text-primary" />
            Source Intelligence
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Measure, rank, and improve every opportunity source. Learn which sources produce value and which waste time.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/sources/discover" className="text-sm px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90">
            Discover Sources
          </Link>
          <Link href="/sources/source-review" className="text-sm px-3 py-1.5 rounded-md border border-border hover:bg-secondary">
            Review Queue ({dashboard.pendingReviews})
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Total Sources" value={dashboard.totalSources} />
        <StatCard label="Active Sources" value={dashboard.activeSources} />
        <StatCard label="Pending Reviews" value={dashboard.pendingReviews} href="/sources/source-review" />
        <StatCard label="Top Source Score" value={dashboard.topSources[0]?.metrics?.intelligenceScore ?? 0} />
      </div>

      {dashboard.recommendations.length > 0 && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Recommended Sources
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboard.recommendations.map((rec) => (
              <div key={rec.sourceId} className="border-b border-border/50 pb-3 last:border-0">
                <div className="flex justify-between items-start gap-2">
                  <Link href={`/sources/intelligence/${rec.sourceId}`} className="font-medium hover:text-primary">
                    {rec.sourceName}
                  </Link>
                  <Badge>{rec.score}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{rec.explanation}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {rec.factors.slice(0, 3).map((f, i) => (
                    <Badge key={i} variant="outline" className="text-xs">{f}</Badge>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <HealthSection
          title="Most Productive"
          icon={TrendingUp}
          items={dashboard.health.mostProductive}
        />
        <HealthSection
          title="Highest Value"
          icon={TrendingUp}
          items={dashboard.health.highestValue}
        />
        <HealthSection
          title="Most Trusted"
          icon={Shield}
          items={dashboard.health.mostTrusted}
        />
        <HealthSection
          title="Needs Review"
          icon={AlertTriangle}
          items={dashboard.health.needsReview}
          warning
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Source Rankings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-2 pr-4">Source</th>
                  <th className="pb-2 pr-4">Reputation</th>
                  <th className="pb-2 pr-4">Score</th>
                  <th className="pb-2 pr-4">Opportunities</th>
                  <th className="pb-2 pr-4">Avg Value</th>
                  <th className="pb-2">Win Rate</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.topSources.map((s) => (
                  <tr key={s.id} className="border-b border-border/50">
                    <td className="py-2 pr-4">
                      <Link href={`/sources/intelligence/${s.id}`} className="hover:text-primary font-medium">
                        {s.name}
                      </Link>
                    </td>
                    <td className="py-2 pr-4">
                      <Badge variant="outline" className="text-xs">
                        {REPUTATION_LABELS[s.reputation]}
                      </Badge>
                    </td>
                    <td className="py-2 pr-4">{s.metrics?.intelligenceScore ?? "—"}</td>
                    <td className="py-2 pr-4">{s.metrics?.totalOpportunities ?? 0}</td>
                    <td className="py-2 pr-4">
                      {s.metrics ? formatCurrency(s.metrics.averageValue) : "—"}
                    </td>
                    <td className="py-2">{s.metrics ? `${s.metrics.winRate}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, href }: { label: string; value: number; href?: string }) {
  const content = (
    <Card className={href ? "hover:border-primary/40 transition-colors" : ""}>
      <CardContent className="pt-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

function HealthSection({
  title,
  icon: Icon,
  items,
  warning,
}: {
  title: string;
  icon: ComponentType<{ className?: string }>;
  items: { sourceId: string; sourceName: string; intelligenceScore?: number; averageValue?: number; healthScore?: number }[];
  warning?: boolean;
}) {
  return (
    <Card className={warning ? "border-yellow-500/30" : ""}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Icon className="h-4 w-4" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {items.length === 0 ? (
          <p className="text-muted-foreground">No data yet.</p>
        ) : (
          items.map((item) => (
            <div key={item.sourceId} className="flex justify-between">
              <Link href={`/sources/intelligence/${item.sourceId}`} className="hover:text-primary">
                {item.sourceName}
              </Link>
              <span className="text-muted-foreground">
                {item.intelligenceScore ?? item.healthScore ?? ""}
                {item.averageValue ? ` · ${formatCurrency(item.averageValue)}` : ""}
              </span>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
