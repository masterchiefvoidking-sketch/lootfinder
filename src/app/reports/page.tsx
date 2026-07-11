import { generateReports } from "@/lib/services/reports";
import { resolveUserId } from "@/lib/auth/scoping";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const userId = await resolveUserId();
  const reports = await generateReports(userId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">
          Track performance, ROI, and outcomes across your loot operations.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Applications Submitted" value={String(reports.applicationsSubmitted)} />
        <MetricCard title="Money Won" value={formatCurrency(reports.moneyWon)} accent />
        <MetricCard title="Average Score" value={String(reports.avgScore)} />
        <MetricCard title="Success Rate" value={`${reports.successRate}%`} />
        <MetricCard title="Time Invested" value={`${Math.round(reports.timeInvestedMinutes / 60)}h`} />
        <MetricCard title="Est. ROI ($/hr)" value={`$${reports.estimatedRoi}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Summary</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Added</p>
              <p className="text-2xl font-bold">{reports.monthlySummary.added}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Won</p>
              <p className="text-2xl font-bold text-primary">{reports.monthlySummary.won}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Value</p>
              <p className="text-2xl font-bold">{formatCurrency(reports.monthlySummary.value)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Yearly Summary</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Added</p>
              <p className="text-2xl font-bold">{reports.yearlySummary.added}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Won</p>
              <p className="text-2xl font-bold text-primary">{reports.yearlySummary.won}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Value</p>
              <p className="text-2xl font-bold">{formatCurrency(reports.yearlySummary.value)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Category Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-2 pr-4">Category</th>
                  <th className="pb-2 pr-4">Count</th>
                  <th className="pb-2 pr-4">Total Value</th>
                  <th className="pb-2">Won</th>
                </tr>
              </thead>
              <tbody>
                {reports.categoryPerformance.map((row) => (
                  <tr key={row.category} className="border-b border-border/50">
                    <td className="py-2 pr-4">{CATEGORY_LABELS[row.category] ?? row.category}</td>
                    <td className="py-2 pr-4">{row.count}</td>
                    <td className="py-2 pr-4">{formatCurrency(row.totalValue)}</td>
                    <td className="py-2">{row.won}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Source Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-2 pr-4">Source</th>
                  <th className="pb-2 pr-4">Opportunities</th>
                  <th className="pb-2 pr-4">Avg Score</th>
                  <th className="pb-2">Won</th>
                </tr>
              </thead>
              <tbody>
                {reports.sourcePerformance.map((row) => (
                  <tr key={row.name} className="border-b border-border/50">
                    <td className="py-2 pr-4">{row.name}</td>
                    <td className="py-2 pr-4">{row.count}</td>
                    <td className="py-2 pr-4">{row.avgScore}</td>
                    <td className="py-2">{row.won}</td>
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

function MetricCard({ title, value, accent }: { title: string; value: string; accent?: boolean }) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className={`text-2xl font-bold ${accent ? "text-primary" : ""}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
