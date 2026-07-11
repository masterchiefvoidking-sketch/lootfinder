import Link from "next/link";
import { getWatchtowerDashboard } from "@/lib/services/radar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { RADAR_DISCLAIMER } from "@/lib/radar";
import { ScanRadarButton } from "@/components/radar/scan-radar-button";
import {
  Radar,
  AlertTriangle,
  Sparkles,
  Clock,
  TrendingUp,
  Eye,
  Bell,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

export const dynamic = "force-dynamic";

const SEVERITY_VARIANT: Record<string, "danger" | "secondary" | "success" | "outline"> = {
  CRITICAL: "danger",
  IMPORTANT: "danger",
  USEFUL: "secondary",
  MINOR: "outline",
  INFORMATIONAL: "outline",
};

export default async function RadarPage() {
  const tower = await getWatchtowerDashboard();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Radar className="h-6 w-6 text-primary" />
            Opportunity Radar
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
            What changed that is actually worth your attention? {RADAR_DISCLAIMER}
          </p>
        </div>
        <ScanRadarButton />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Eye} label="Watchlists" value={String(tower.stats.totalWatchlists)} />
        <MetricCard icon={Bell} label="Unread Alerts" value={String(tower.stats.unreadAlerts)} accent />
        <MetricCard icon={RefreshCw} label="Recent Changes" value={String(tower.stats.recentChangeCount)} />
        <MetricCard icon={TrendingUp} label="Active Lists" value={String(tower.stats.activeWatchlists)} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/radar/watchlists" className="text-primary hover:underline">Watchlists →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/radar/alerts" className="text-primary hover:underline">All Alerts →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/radar/rules" className="text-primary hover:underline">Radar Rules →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/radar/settings" className="text-primary hover:underline">Quiet Hours & Digests →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/radar/missed" className="text-primary hover:underline">Missed Opportunities →</Link>
      </div>

      {tower.highPriorityAlerts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            High Priority Alerts
          </h2>
          <div className="space-y-2">
            {tower.highPriorityAlerts.map((alert) => (
              <Card key={alert.id} className={alert.severity === "CRITICAL" ? "border-red-500/40" : ""}>
                <CardContent className="py-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={SEVERITY_VARIANT[alert.severity] ?? "outline"} className="text-[10px]">
                          {alert.severity}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">Score: {alert.priorityScore}</Badge>
                        {!alert.isRead && <Badge variant="secondary" className="text-[10px]">New</Badge>}
                      </div>
                      <Link href={`/radar/diff/${alert.id}`} className="font-medium hover:text-primary">
                        {alert.title}
                      </Link>
                      <p className="text-sm text-muted-foreground mt-0.5">{alert.summary}</p>
                      <p className="text-xs text-primary mt-1">{alert.recommendation}</p>
                    </div>
                    {alert.diffs[0] && (
                      <div className="text-right text-sm shrink-0">
                        <p className="text-muted-foreground text-xs">{alert.diffs[0].label}</p>
                        <p className="line-through text-xs">{alert.diffs[0].beforeValue}</p>
                        <p className="font-semibold text-primary">{alert.diffs[0].afterValue}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Legendary Opportunities" icon={Sparkles}>
          {tower.legendary.length === 0 ? (
            <p className="text-sm text-muted-foreground">No legendary opportunities right now.</p>
          ) : (
            tower.legendary.map((o) => (
              <Link key={o.id} href={`/opportunities/${o.id}`} className="block text-sm hover:text-primary py-1">
                {o.title} — {formatCurrency(o.estimatedValue)} (score {o.score?.totalScore})
              </Link>
            ))
          )}
        </SectionCard>

        <SectionCard title="Upcoming Deadlines" icon={Clock}>
          {tower.upcomingDeadlines.map((o) => (
            <Link key={o.id} href={`/opportunities/${o.id}`} className="block text-sm hover:text-primary py-1">
              {o.title} — {o.deadline?.toLocaleDateString()}
            </Link>
          ))}
        </SectionCard>

        <SectionCard title="Trending Sources" icon={TrendingUp}>
          {tower.trendingSources.map((s) => (
            <p key={s.id} className="text-sm py-1">
              {s.name} <span className="text-muted-foreground">· popularity {s.popularity}</span>
            </p>
          ))}
        </SectionCard>

        <SectionCard title="Inactive Watchlists" icon={Eye}>
          {tower.inactiveWatchlists.length === 0 ? (
            <p className="text-sm text-muted-foreground">All watchlists active.</p>
          ) : (
            tower.inactiveWatchlists.map((w) => (
              <Link key={w.id} href={`/radar/watchlists`} className="block text-sm text-yellow-400 py-1">
                {w.name} — needs attention
              </Link>
            ))
          )}
        </SectionCard>
      </div>

      {tower.trends.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Trend Detection</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {tower.trends.map((t) => (
              <Card key={t.id}>
                <CardContent className="py-3 text-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className="text-[10px]">{t.observationType}</Badge>
                    <Badge variant="outline" className="text-[10px]">{t.direction}</Badge>
                  </div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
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

function SectionCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
