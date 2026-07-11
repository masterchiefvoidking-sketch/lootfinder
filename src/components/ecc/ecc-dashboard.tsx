"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import type { ExecutiveDashboardData } from "@/lib/services/ecc";
import type { WidgetConfig } from "@/lib/ecc";
import { ECC_DISCLAIMER } from "@/lib/ecc";
import {
  Target,
  Sparkles,
  Clock,
  FileText,
  DollarSign,
  Trophy,
  Zap,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  FolderKanban,
  Store,
  Bot,
  Calendar,
  Activity,
  Shield,
  ListChecks,
  Rss,
  ArrowRight,
} from "lucide-react";

const PRIORITY_VARIANT: Record<string, "danger" | "secondary" | "success" | "outline"> = {
  CRITICAL: "danger",
  HIGH: "danger",
  MEDIUM: "secondary",
  LOW: "outline",
  INFORMATIONAL: "outline",
};

interface EccDashboardProps {
  data: ExecutiveDashboardData;
}

export function EccDashboard({ data }: EccDashboardProps) {
  const visibleWidgets = data.widgets.filter((w) => w.isVisible);

  return (
    <div className="space-y-6">
      <DailyBriefingPanel brief={data.dailyBrief} />

      <FinancialSnapshotBar financial={data.financial} />

      {data.risks.length > 0 && (
        <RiskAlertStrip risks={data.risks.slice(0, 3)} total={data.risks.length} />
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiCard icon={Target} label="Opportunities" value={String(data.stats.total)} />
        <KpiCard icon={Sparkles} label="New Today" value={String(data.stats.newToday)} accent />
        <KpiCard icon={Zap} label="Legendary" value={String(data.stats.legendary)} accent />
        <KpiCard icon={Clock} label="Expiring Soon" value={String(data.stats.expiringSoon)} />
        <KpiCard icon={FileText} label="Active Apps" value={String(data.stats.activeApplications)} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleWidgets.map((widget) => (
          <WidgetCard key={widget.widgetType} widget={widget} data={data} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DecisionQueuePanel decisions={data.decisions} />
        <IntelligenceFeedPanel feed={data.feed} />
      </div>

      <TimelinePreview events={data.timeline.slice(0, 8)} />

      <p className="text-xs text-muted-foreground">{ECC_DISCLAIMER}</p>
    </div>
  );
}

function KpiCard({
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

function DailyBriefingPanel({ brief }: { brief: ExecutiveDashboardData["dailyBrief"] }) {
  return (
    <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            Daily Briefing
          </CardTitle>
          <Link href="/ecc/briefing" className="text-xs text-primary hover:underline flex items-center gap-1">
            Full brief <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {brief.items.length} items · Est. value {formatCurrency(brief.estimatedPotentialValue)} ·{" "}
          {Math.round(brief.estimatedTimeRequired / 60)}h required
        </p>
        <div className="space-y-1">
          {brief.items.slice(0, 4).map((item, i) => (
            <div key={i} className="flex items-start gap-2 text-sm">
              <Badge variant={PRIORITY_VARIANT[item.priority] ?? "outline"} className="text-[10px] shrink-0 mt-0.5">
                {item.priority}
              </Badge>
              <div>
                {item.href ? (
                  <Link href={item.href} className="font-medium hover:text-primary">
                    {item.title}
                  </Link>
                ) : (
                  <span className="font-medium">{item.title}</span>
                )}
                <p className="text-xs text-muted-foreground">{item.reason}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function FinancialSnapshotBar({ financial }: { financial: ExecutiveDashboardData["financial"] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-primary" />
            Financial Snapshot
          </CardTitle>
          <Link href="/wealth" className="text-xs text-primary hover:underline">
            Wealth dashboard →
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <FinancialMetric label="Confirmed Value" value={formatCurrency(financial.confirmedValue)} confirmed />
          <FinancialMetric label="Pipeline (Est.)" value={formatCurrency(financial.estimatedPipelineValue)} />
          <FinancialMetric label="Money Saved" value={formatCurrency(financial.moneySaved)} confirmed />
          <FinancialMetric label="Money Earned" value={formatCurrency(financial.moneyEarned)} confirmed />
          <FinancialMetric label="ROI" value={`${financial.roi}%`} />
          <FinancialMetric label="Return/Hour" value={formatCurrency(financial.returnPerHour)} />
          <FinancialMetric label="Active Funding" value={String(financial.activeFundingRequests)} />
          <FinancialMetric label="Outstanding (Est.)" value={formatCurrency(financial.estimatedOutstandingValue)} />
        </div>
      </CardContent>
    </Card>
  );
}

function FinancialMetric({
  label,
  value,
  confirmed,
}: {
  label: string;
  value: string;
  confirmed?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground flex items-center gap-1">
        {label}
        {confirmed && <CheckCircle2 className="h-3 w-3 text-green-500" />}
      </p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}

function RiskAlertStrip({ risks, total }: { risks: ExecutiveDashboardData["risks"]; total: number }) {
  return (
    <Card className="border-red-500/30 bg-red-500/5">
      <CardContent className="py-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium flex items-center gap-2">
            <Shield className="h-4 w-4 text-red-400" />
            Risk Center — {total} issue{total !== 1 ? "s" : ""}
          </p>
          <Link href="/ecc/risks" className="text-xs text-primary hover:underline">
            View all →
          </Link>
        </div>
        <div className="space-y-1">
          {risks.map((r) => (
            <p key={r.id} className="text-xs text-muted-foreground">
              <Badge variant="danger" className="text-[10px] mr-1">{r.severity}</Badge>
              {r.title} — {r.suggestedAction}
            </p>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function WidgetCard({ widget, data }: { widget: WidgetConfig; data: ExecutiveDashboardData }) {
  const span = widget.columnSpan >= 2 ? "md:col-span-2" : "";

  return (
    <Card className={`h-full ${span}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{widget.title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm space-y-1">
        <WidgetContent widgetType={widget.widgetType} data={data} />
      </CardContent>
    </Card>
  );
}

function WidgetContent({
  widgetType,
  data,
}: {
  widgetType: WidgetConfig["widgetType"];
  data: ExecutiveDashboardData;
}) {
  switch (widgetType) {
    case "OPPORTUNITIES_ACTION":
      return data.actionOpps.length ? (
        data.actionOpps.map((o) => (
          <Link key={o.id} href={`/opportunities/${o.id}`} className="block hover:text-primary">
            {o.title} <span className="text-muted-foreground">({o.status})</span>
          </Link>
        ))
      ) : (
        <p className="text-muted-foreground">No actions required</p>
      );
    case "LEGENDARY_LOOT":
      return data.legendaryOpps.length ? (
        data.legendaryOpps.map((o) => (
          <Link key={o.id} href={`/opportunities/${o.id}`} className="block hover:text-primary">
            {o.title} — {formatCurrency(o.value)} (score {o.score})
          </Link>
        ))
      ) : (
        <p className="text-muted-foreground">No legendary loot yet</p>
      );
    case "EXPIRING_WEEK":
      return data.expiringOpps.length ? (
        data.expiringOpps.map((o) => (
          <Link key={o.id} href={`/opportunities/${o.id}`} className="block hover:text-primary">
            {o.title} — {o.deadline.toLocaleDateString()}
          </Link>
        ))
      ) : (
        <p className="text-muted-foreground">Nothing expiring this week</p>
      );
    case "APPLICATIONS_PROGRESS":
      return (
        <p>
          <span className="font-semibold">{data.stats.activeApplications}</span> active applications
          <Link href="/applications" className="text-primary ml-2 text-xs hover:underline">View →</Link>
        </p>
      );
    case "FINANCIAL_IMPACT":
      return (
        <p className="flex items-center gap-1">
          <TrendingUp className="h-4 w-4 text-primary" />
          Est. pipeline: {formatCurrency(data.financial.estimatedPipelineValue)}
        </p>
      );
    case "CONFIRMED_VALUE":
      return (
        <p className="flex items-center gap-1">
          <Trophy className="h-4 w-4 text-primary" />
          Confirmed: {formatCurrency(data.financial.confirmedValue)}
        </p>
      );
    case "ACTIVE_PROJECTS":
      return (
        <p>
          <FolderKanban className="h-4 w-4 inline mr-1" />
          {data.planner.activeProjects} active / {data.planner.totalProjects} total
          <Link href="/projects" className="text-primary ml-2 text-xs hover:underline">View →</Link>
        </p>
      );
    case "FUNDING_PIPELINE":
      return (
        <p>
          {data.financial.activeFundingRequests} active funding requests
          <Link href="/funding" className="text-primary ml-2 text-xs hover:underline">View →</Link>
        </p>
      );
    case "MARKETPLACE_DEALS":
      return (
        <p>
          <Store className="h-4 w-4 inline mr-1" />
          {data.marketplace.legendaryDeals} legendary · {data.marketplace.excellentDeals} excellent deals
        </p>
      );
    case "AUTOMATION_STATUS":
      return (
        <p>
          <Bot className="h-4 w-4 inline mr-1" />
          {data.automation.activeRules} rules active
          {data.automation.pendingApprovals > 0 && (
            <span className="text-yellow-400 ml-1">
              · {data.automation.pendingApprovals} pending approvals
            </span>
          )}
        </p>
      );
    case "UPCOMING_DEADLINES":
      return data.reminders.length ? (
        data.reminders.slice(0, 4).map((r) => (
          <p key={r.id} className="text-xs">
            <Calendar className="h-3 w-3 inline mr-1" />
            {r.title} — {r.dueAt.toLocaleDateString()}
          </p>
        ))
      ) : (
        <p className="text-muted-foreground">No upcoming deadlines</p>
      );
    case "SYSTEM_HEALTH":
      return (
        <div className="space-y-1 text-xs">
          <p className="flex items-center gap-1">
            <Activity className="h-3 w-3" />
            Status: <span className="text-green-400 font-medium">{data.systemHealth.status}</span>
          </p>
          <p>{data.systemHealth.opportunityCount.toLocaleString()} opportunities indexed</p>
          <p>{data.systemHealth.projectCount} projects · {data.systemHealth.automationCount} automations</p>
        </div>
      );
    default:
      return <p className="text-muted-foreground">Widget data unavailable</p>;
  }
}

function DecisionQueuePanel({ decisions }: { decisions: ExecutiveDashboardData["decisions"] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-primary" />
            Decision Queue
          </CardTitle>
          <Link href="/ecc/decisions" className="text-xs text-primary hover:underline">View all →</Link>
        </div>
      </CardHeader>
      <CardContent>
        {decisions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pending decisions</p>
        ) : (
          <div className="space-y-2">
            {decisions.slice(0, 5).map((d) => (
              <div key={d.id} className="text-sm border-b border-border/50 pb-2 last:border-0">
                <div className="flex items-center gap-2">
                  <Badge variant={PRIORITY_VARIANT[d.priority] ?? "outline"} className="text-[10px]">
                    {d.priority}
                  </Badge>
                  <span className="font-medium">{d.title}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{d.description}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function IntelligenceFeedPanel({ feed }: { feed: ExecutiveDashboardData["feed"] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Rss className="h-4 w-4 text-primary" />
            Intelligence Feed
          </CardTitle>
          <Link href="/discover" className="text-xs text-primary hover:underline">Discover →</Link>
        </div>
      </CardHeader>
      <CardContent>
        {feed.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent intelligence</p>
        ) : (
          <div className="space-y-2">
            {feed.slice(0, 5).map((item) => (
              <div key={item.id} className="text-sm">
                {item.href ? (
                  <Link href={item.href} className="font-medium hover:text-primary">{item.title}</Link>
                ) : (
                  <span className="font-medium">{item.title}</span>
                )}
                <p className="text-xs text-muted-foreground">
                  {item.reason} · {item.source} ({item.confidence})
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TimelinePreview({ events }: { events: ExecutiveDashboardData["timeline"] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            Executive Timeline
          </CardTitle>
          <Link href="/ecc/timeline" className="text-xs text-primary hover:underline">Full timeline →</Link>
        </div>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent activity</p>
        ) : (
          <div className="space-y-2">
            {events.map((e) => (
              <div key={e.id} className="flex items-start gap-3 text-sm">
                <span className="text-xs text-muted-foreground w-20 shrink-0">
                  {e.date.toLocaleDateString()}
                </span>
                <div>
                  {e.href ? (
                    <Link href={e.href} className="font-medium hover:text-primary">{e.title}</Link>
                  ) : (
                    <span className="font-medium">{e.title}</span>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {e.category}{e.description ? ` · ${e.description}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function EccSearchBar() {
  return (
    <form action="/ecc/search" method="GET" className="flex gap-2">
      <input
        name="q"
        type="search"
        placeholder="Search opportunities, projects, documents, goals..."
        className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
      />
      <button
        type="submit"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Search
      </button>
    </form>
  );
}
