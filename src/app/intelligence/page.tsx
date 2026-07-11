import type { ComponentType } from "react";
import {
  getIntelligenceDashboard,
  getGoals,
  getIntelligenceSettings,
  seedDefaultGoalsIfEmpty,
} from "@/lib/services/intelligence";
import { requireAuthContext } from "@/lib/auth";
import { IntelligenceControls } from "@/components/intelligence/intelligence-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/lib/constants";
import { Brain, TrendingUp, Target, Clock, DollarSign } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function IntelligencePage() {
  const ctx = await requireAuthContext();
  await seedDefaultGoalsIfEmpty(ctx.userId);
  const [dashboard, goals, settings] = await Promise.all([
    getIntelligenceDashboard(),
    getGoals(),
    getIntelligenceSettings(),
  ]);

  const { metrics, learningStatus } = dashboard;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Brain className="h-6 w-6 text-primary" />
          Personal Intelligence
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Your engine learns from real outcomes to recommend opportunities you are most likely to complete and benefit from.
          All learning is transparent, local, and under your control.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Target}
          title="Success Rate"
          value={`${metrics.applicationSuccessRate}%`}
        />
        <MetricCard
          icon={DollarSign}
          title="Value Captured"
          value={formatCurrency(dashboard.estimatedValueCaptured)}
        />
        <MetricCard
          icon={Clock}
          title="Time Invested"
          value={`${Math.round(metrics.timeInvestedMinutes / 60)}h`}
        />
        <MetricCard
          icon={TrendingUp}
          title="Return / Hour"
          value={metrics.estimatedReturnPerHour > 0 ? `$${metrics.estimatedReturnPerHour}` : "—"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Performance Insights</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
              <Stat label="Completed" value={String(dashboard.completedOpportunities)} />
              <Stat label="Pending" value={String(dashboard.pendingOpportunities)} />
              <Stat label="Avg Monthly Value" value={formatCurrency(dashboard.averageMonthlyValue)} />
              <Stat label="Completion Rate" value={`${metrics.completionRate}%`} />
              <Stat label="Avg Decision Time" value={`${metrics.averageDecisionTimeDays}d`} />
              <Stat label="Learning Events" value={String(learningStatus.eventCount)} />
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top Categories</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {dashboard.topCategories.length === 0 ? (
                  <p className="text-muted-foreground">Interact with opportunities to build category preferences.</p>
                ) : (
                  dashboard.topCategories.map((c) => (
                    <div key={c.category} className="flex justify-between">
                      <span>{CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}</span>
                      <span className="text-muted-foreground">{c.wins} wins · score {c.score}</span>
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
                  <p className="text-muted-foreground">Save and complete opportunities to learn source preferences.</p>
                ) : (
                  dashboard.topSources.map((s) => (
                    <div key={s.sourceId} className="flex justify-between">
                      <span>{s.name}</span>
                      <span className="text-muted-foreground">{s.wins} wins · score {s.score}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {dashboard.recentTrends.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  {dashboard.recentTrends.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {dashboard.overlookedAreas.length > 0 && (
            <Card className="border-yellow-500/30">
              <CardHeader>
                <CardTitle className="text-base">Areas to Explore</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  {dashboard.overlookedAreas.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {metrics.categorySuccessRates.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Category Success Rates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="pb-2 pr-4">Category</th>
                        <th className="pb-2 pr-4">Rate</th>
                        <th className="pb-2">Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.categorySuccessRates.map((c) => (
                        <tr key={c.category} className="border-b border-border/50">
                          <td className="py-2 pr-4">
                            {CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS] ?? c.category}
                          </td>
                          <td className="py-2 pr-4">{c.rate}%</td>
                          <td className="py-2">{c.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <IntelligenceControls
          learningEnabled={settings.learningEnabled}
          learningPaused={settings.learningPaused}
          goals={goals}
        />
      </div>

      <Card className="bg-muted/30">
        <CardContent className="pt-4 text-xs text-muted-foreground space-y-1">
          <p><strong>Privacy:</strong> Learning data is stored locally in your database. We distinguish user-provided settings, observed interactions, and system-generated recommendations.</p>
          <p>We never infer sensitive personal attributes or sell behavioral data.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
          <Icon className="h-4 w-4" />
          {title}
        </div>
        <p className="text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}
