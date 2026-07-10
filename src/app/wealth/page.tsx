import Link from "next/link";
import {
  getWealthDashboard,
  getValueTimeline,
  getAttributionChains,
  getWealthGoals,
  getAchievements,
  seedWealthGoalsIfEmpty,
} from "@/lib/services/wealth";
import { WealthExportControls } from "@/components/wealth/export-controls";
import { ValueStatusBadge } from "@/components/wealth/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/lib/constants";
import { OPPORTUNITY_COST_DISCLAIMER } from "@/lib/wealth";
import type { TimelinePeriod } from "@/generated/prisma/client";
import {
  DollarSign,
  TrendingUp,
  Clock,
  Target,
  Trophy,
  Calendar,
  AlertTriangle,
  Link2,
  Award,
  PiggyBank,
  Wallet,
} from "lucide-react";

export const dynamic = "force-dynamic";

const PERIODS: { value: TimelinePeriod; label: string }[] = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "YEARLY", label: "Yearly" },
  { value: "LIFETIME", label: "Lifetime" },
];

export default async function WealthPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const { period: periodParam } = await searchParams;
  const period = (PERIODS.find((p) => p.value === periodParam)?.value ?? "MONTHLY") as TimelinePeriod;

  await seedWealthGoalsIfEmpty();
  const [dashboard, timeline, attribution, goals, achievements] = await Promise.all([
    getWealthDashboard(),
    getValueTimeline(period),
    getAttributionChains(),
    getWealthGoals(),
    getAchievements(),
  ]);

  const { metrics } = dashboard;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="h-6 w-6 text-primary" />
            Wealth Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Honest, auditable picture of the financial value you&apos;ve realized through LootFinder.
            Estimated and confirmed values are clearly distinguished — every dollar traces back to an opportunity.
          </p>
        </div>
        <WealthExportControls />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={DollarSign}
          title="Lifetime Value"
          value={formatCurrency(metrics.lifetimeValue)}
          sub={`${formatCurrency(metrics.lifetimeValueConfirmed)} confirmed`}
          accent
        />
        <MetricCard
          icon={PiggyBank}
          title="This Month"
          value={formatCurrency(dashboard.thisMonth.earned + dashboard.thisMonth.saved)}
          sub={`${formatCurrency(dashboard.thisMonth.confirmed)} confirmed`}
        />
        <MetricCard
          icon={TrendingUp}
          title="This Year"
          value={formatCurrency(dashboard.thisYear.earned + dashboard.thisYear.saved)}
          sub={`${formatCurrency(dashboard.thisYear.confirmed)} confirmed`}
        />
        <MetricCard
          icon={Target}
          title="Return / Hour"
          value={metrics.returnPerHour > 0 ? `$${metrics.returnPerHour}` : "—"}
          sub="Based on confirmed value"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Wallet} title="Money Earned" value={formatCurrency(metrics.moneyEarned)} sub={`${formatCurrency(metrics.moneyEarnedConfirmed)} confirmed`} />
        <MetricCard icon={PiggyBank} title="Money Saved" value={formatCurrency(metrics.moneySaved)} sub={`${formatCurrency(metrics.moneySavedConfirmed)} confirmed`} />
        <MetricCard icon={TrendingUp} title="Avg ROI" value={`${metrics.confirmedRoi}%`} sub={`${metrics.estimatedRoi}% estimated`} />
        <MetricCard icon={Clock} title="Hours Invested" value={`${metrics.hoursInvested}h`} sub={`${metrics.applicationsWon}/${metrics.applicationsSubmitted} won`} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={Target} title="Applications Pending" value={String(dashboard.pendingApplications)} />
        <MetricCard icon={Calendar} title="Upcoming Deadlines" value={String(dashboard.upcomingDeadlines)} sub="Next 7 days" />
        <MetricCard icon={Trophy} title="Legendary Loot" value={String(dashboard.legendaryLootCaptured)} sub="Score 90+ won" accent />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Value Timeline</CardTitle>
              <div className="flex flex-wrap gap-1">
                {PERIODS.map((p) => (
                  <Link
                    key={p.value}
                    href={`/wealth?period=${p.value}`}
                    className={`text-xs px-2 py-1 rounded-md transition-colors ${
                      period === p.value
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-muted-foreground hover:bg-secondary"
                    }`}
                  >
                    {p.label}
                  </Link>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <p className="text-sm text-muted-foreground">No financial events recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="pb-2 pr-4">Period</th>
                        <th className="pb-2 pr-4 text-right">Found</th>
                        <th className="pb-2 pr-4 text-right">Claimed</th>
                        <th className="pb-2 pr-4 text-right">Confirmed</th>
                        <th className="pb-2 pr-4 text-right">Earned</th>
                        <th className="pb-2 text-right">Saved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timeline.slice(-12).map((bucket) => (
                        <tr key={bucket.period} className="border-b border-border/50">
                          <td className="py-2 pr-4 font-medium">{bucket.period}</td>
                          <td className="py-2 pr-4 text-right">{formatCurrency(bucket.valueFound)}</td>
                          <td className="py-2 pr-4 text-right">{formatCurrency(bucket.valueClaimed)}</td>
                          <td className="py-2 pr-4 text-right text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(bucket.valueConfirmed)}
                          </td>
                          <td className="py-2 pr-4 text-right">{formatCurrency(bucket.moneyEarned)}</td>
                          <td className="py-2 text-right">{formatCurrency(bucket.moneySaved)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Link2 className="h-4 w-4" />
                Opportunity Attribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {attribution.length === 0 ? (
                <p className="text-sm text-muted-foreground">Record income or savings to build attribution chains.</p>
              ) : (
                <div className="space-y-3">
                  {attribution.slice(0, 10).map((chain) => (
                    <div key={`${chain.type}-${chain.opportunityId}`} className="rounded-lg border border-border p-3 text-sm">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-medium">{chain.opportunityTitle}</span>
                        <div className="flex items-center gap-2">
                          <ValueStatusBadge status={chain.status} />
                          <span className="font-bold">{formatCurrency(chain.amount)}</span>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground space-y-0.5">
                        {chain.sourceName && <p>Source: {chain.sourceName}</p>}
                        <p>Category: {chain.category}</p>
                        {chain.submissionDate && <p>Submitted: {chain.submissionDate.toLocaleDateString()}</p>}
                        {chain.approvalDate && <p>Approved: {chain.approvalDate.toLocaleDateString()}</p>}
                        {chain.paymentDate && <p>Payment: {chain.paymentDate.toLocaleDateString()}</p>}
                        {chain.evidenceCount > 0 && <p>Evidence: {chain.evidenceCount} attachment(s)</p>}
                        {chain.opportunityId && (
                          <Link href={`/opportunities/${chain.opportunityId}`} className="text-primary hover:underline">
                            View opportunity →
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">ROI Engine</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
              <Stat label="Estimated ROI" value={`${metrics.estimatedRoi}%`} />
              <Stat label="Confirmed ROI" value={`${metrics.confirmedRoi}%`} accent />
              <Stat label="Estimated Savings" value={formatCurrency(metrics.estimatedSavings)} />
              <Stat label="Confirmed Savings" value={formatCurrency(metrics.confirmedSavings)} accent />
              <Stat label="Money Invested" value={formatCurrency(metrics.moneyInvested)} />
              <Stat label="Approval Rate" value={`${metrics.approvalRate}%`} />
              <Stat label="Avg Opportunity Value" value={formatCurrency(metrics.averageOpportunityValue)} />
              <Stat label="Avg Time / Opportunity" value={`${metrics.averageTimePerOpportunity}h`} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Goals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {goals.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active goals.</p>
              ) : (
                goals.map((goal) => (
                  <div key={goal.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{goal.title}</span>
                      <span className="text-muted-foreground">{goal.percent}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${goal.percent}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Award className="h-4 w-4" />
                Achievements
              </CardTitle>
            </CardHeader>
            <CardContent>
              {achievements.length === 0 ? (
                <p className="text-sm text-muted-foreground">Complete opportunities to unlock achievements.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {achievements.map((a) => (
                    <li key={a.id} className="flex items-start gap-2">
                      <Trophy className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">{a.title}</p>
                        <p className="text-xs text-muted-foreground">{a.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Categories</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {dashboard.topCategories.length === 0 ? (
                <p className="text-muted-foreground">No category data yet.</p>
              ) : (
                dashboard.topCategories.map((c) => (
                  <div key={c.category} className="flex justify-between">
                    <span>{CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}</span>
                    <span>
                      {formatCurrency(c.value)}
                      <span className="text-muted-foreground text-xs ml-1">({formatCurrency(c.confirmed)} conf.)</span>
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Sources</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {dashboard.topSources.length === 0 ? (
                <p className="text-muted-foreground">No source data yet.</p>
              ) : (
                dashboard.topSources.map((s) => (
                  <div key={s.sourceId} className="flex justify-between">
                    <span>{s.name}</span>
                    <span>
                      {formatCurrency(s.value)}
                      <span className="text-muted-foreground text-xs ml-1">({formatCurrency(s.confirmed)} conf.)</span>
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Opportunity Performance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <RankingSection title="Highest Value" items={dashboard.rankings.highestValue} format={(v) => formatCurrency(Number(v))} />
            <RankingSection title="Highest ROI ($/hr)" items={dashboard.rankings.highestRoi} format={(v) => `$${v}`} />
            <RankingSection title="Lowest Effort" items={dashboard.rankings.lowestEffort} format={(v) => String(v)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Opportunity Cost
              <span className="text-xs font-normal text-muted-foreground">(estimate)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <Stat label="Applications Abandoned" value={String(dashboard.opportunityCost.applicationsAbandoned)} />
              <Stat label="Deadlines Missed" value={String(dashboard.opportunityCost.deadlinesMissed)} />
              <Stat label="Potential Value Lost" value={formatCurrency(dashboard.opportunityCost.potentialValueLost)} />
              <Stat label="Time on Unsuccessful" value={`${Math.round(dashboard.opportunityCost.timeOnUnsuccessful / 60)}h`} />
            </div>
            <p className="text-xs text-muted-foreground italic border-t border-border pt-3">
              {OPPORTUNITY_COST_DISCLAIMER}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
  sub,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Icon className={`h-3.5 w-3.5 ${accent ? "text-primary" : ""}`} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className={`text-2xl font-bold ${accent ? "text-primary" : ""}`}>{value}</div>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={`font-semibold ${accent ? "text-primary" : ""}`}>{value}</p>
    </div>
  );
}

function RankingSection({
  title,
  items,
  format,
}: {
  title: string;
  items: { title: string; value: number | string; opportunityId?: string }[];
  format: (v: number | string) => string;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-1">{title}</p>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.opportunityId ?? item.title} className="flex justify-between gap-2">
            {item.opportunityId ? (
              <Link href={`/opportunities/${item.opportunityId}`} className="truncate hover:text-primary">
                {item.title}
              </Link>
            ) : (
              <span className="truncate">{item.title}</span>
            )}
            <span className="font-medium shrink-0">{format(item.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
