import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectPlannerDetail } from "@/lib/services/planner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import {
  PROJECT_TYPE_LABELS,
  PROJECT_STATUS_LABELS,
  TASK_STATUS_LABELS,
  OPPORTUNITY_LINK_LABELS,
} from "@/lib/planner";
import type { ProjectType, ProjectStatus } from "@/generated/prisma/client";
import {
  ArrowLeft,
  AlertTriangle,
  Calendar,
  CheckSquare,
  DollarSign,
  FileText,
  Link2,
  ShoppingCart,
  Target,
  TrendingUp,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProjectPlannerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getProjectPlannerDetail(id);
  if (!detail) notFound();

  const { project, budget, gap, progress, upcomingDeadlines, sortedTasks, openRisks, autoRisks, financialImpact, recentActivity } = detail;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <Link href="/projects" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 mb-2">
            <ArrowLeft className="h-4 w-4" /> All Projects
          </Link>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="text-sm text-muted-foreground">
            {PROJECT_TYPE_LABELS[project.projectType as ProjectType]}
            · {PROJECT_STATUS_LABELS[project.status as ProjectStatus]}
            · {project.location || "No location"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/funding/${id}`}>Funding Stack</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/discover">Find Opportunities</Link>
          </Button>
        </div>
      </div>

      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-sm font-medium">Project Health</p>
              <p className="text-3xl font-bold text-primary">{progress.overallHealth}%</p>
              <p className="text-xs text-muted-foreground">{progress.healthLabel}</p>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 text-center text-xs">
              <ProgressPill label="Budget" value={progress.budgetCompletion} />
              <ProgressPill label="Tasks" value={progress.taskCompletion} />
              <ProgressPill label="Funding" value={progress.fundingCompletion} />
              <ProgressPill label="Docs" value={progress.documentCompletion} />
              <ProgressPill label="Timeline" value={progress.timelineCompletion} />
              <ProgressPill label="Opps" value={progress.opportunityCompletion} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={DollarSign} title="Est. Financial Impact" value={formatCurrency(financialImpact)} />
        <MetricCard icon={Target} title="Remaining Gap" value={formatCurrency(gap.remainingGap)} />
        <MetricCard icon={CheckSquare} title="Outstanding Tasks" value={String(detail.outstandingTasks)} />
        <MetricCard icon={AlertTriangle} title="Open Risks" value={String(openRisks)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <DollarSign className="h-4 w-4" /> Budget Planner
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <BudgetRow label="Total Estimated" estimated={budget.totalEstimated} confirmed={budget.totalConfirmed} />
            <BudgetRow label="Grants" estimated={budget.grants} confirmed={0} />
            <BudgetRow label="Rebates" estimated={budget.rebates} confirmed={0} />
            <BudgetRow label="Financing" estimated={budget.financing} confirmed={0} />
            <BudgetRow label="Out-of-Pocket" estimated={budget.outOfPocket} confirmed={0} />
            <BudgetRow label="Contingency" estimated={budget.contingency} confirmed={0} />
            <div className="pt-2 border-t border-border flex justify-between font-medium">
              <span>Variance</span>
              <span className={budget.variance > 0 ? "text-amber-600" : "text-emerald-600"}>
                {formatCurrency(budget.variance)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Link2 className="h-4 w-4" /> Opportunity Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {project.projectOpportunities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No linked opportunities. Search and link from Discover.</p>
            ) : (
              project.projectOpportunities.map((link) => (
                <div key={link.id} className="flex items-center justify-between text-sm py-1 border-b border-border/50">
                  <Link href={`/opportunities/${link.opportunityId}`} className="hover:text-primary line-clamp-1">
                    {link.opportunity.title}
                  </Link>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className="text-[10px]">
                      {OPPORTUNITY_LINK_LABELS[link.status]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{formatCurrency(link.contributedValue)}</span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CheckSquare className="h-4 w-4" /> Tasks
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {sortedTasks.slice(0, 8).map((task) => (
              <div key={task.id} className="flex items-center justify-between text-sm py-1">
                <span className={task.status === "COMPLETED" ? "line-through text-muted-foreground" : ""}>
                  {task.title}
                </span>
                <Badge variant="outline" className="text-[10px]">{TASK_STATUS_LABELS[task.status]}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4" /> Upcoming Deadlines
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {upcomingDeadlines.length === 0 ? (
              <p className="text-muted-foreground">No upcoming deadlines.</p>
            ) : (
              upcomingDeadlines.map((d) => (
                <div key={d.id} className="flex justify-between py-1 border-b border-border/50">
                  <span>{d.title}</span>
                  <span className="text-muted-foreground">{d.date?.toLocaleDateString()}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Risk Register
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {project.risks.filter((r) => !r.isResolved).map((r) => (
              <div key={r.id} className="py-1 border-b border-border/50">
                <div className="flex justify-between">
                  <span className="font-medium">{r.title}</span>
                  <Badge variant="outline" className="text-[10px]">{r.severity}</Badge>
                </div>
                {r.mitigation && <p className="text-xs text-muted-foreground mt-0.5">{r.mitigation}</p>}
              </div>
            ))}
            {autoRisks.map((r, i) => (
              <div key={`auto-${i}`} className="py-1 border-b border-border/50 opacity-80">
                <div className="flex justify-between">
                  <span>{r.title}</span>
                  <Badge variant="secondary" className="text-[10px]">auto-detected</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" /> Procurement
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {project.purchases.length === 0 ? (
              <p className="text-muted-foreground">No planned purchases yet.</p>
            ) : (
              project.purchases.map((p) => (
                <div key={p.id} className="flex justify-between py-1 border-b border-border/50">
                  <div>
                    <span>{p.item}</span>
                    {p.listing && (
                      <Link href={`/marketplace/${p.listingId}`} className="text-xs text-primary ml-2 hover:underline">
                        View listing
                      </Link>
                    )}
                  </div>
                  <span>{formatCurrency(p.estimatedCost)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" /> Documents
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-xs text-muted-foreground mb-2">
              {project.documents.filter((d) => d.isCompleted).length}/{project.documents.length} checklist items
              · {project.vaultDocuments.length} vault documents
            </p>
            {project.documents.slice(0, 5).map((d) => (
              <div key={d.id} className="flex justify-between py-1">
                <span>{d.title}</span>
                <Badge variant={d.isCompleted ? "success" : "outline"} className="text-[10px]">
                  {d.isCompleted ? "done" : "needed"}
                </Badge>
              </div>
            ))}
            <Link href="/vault" className="text-xs text-primary hover:underline">Open Vault →</Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {recentActivity.length === 0 ? (
              <p className="text-muted-foreground">No activity yet.</p>
            ) : (
              recentActivity.slice(0, 8).map((a) => (
                <div key={a.id} className="py-1 border-b border-border/50">
                  <p className="font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{a.createdAt.toLocaleString()}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ProgressPill({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="font-bold">{value}%</p>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4 flex items-center gap-3">
        <Icon className="h-5 w-5 text-primary shrink-0" />
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-lg font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function BudgetRow({
  label,
  estimated,
  confirmed,
}: {
  label: string;
  estimated: number;
  confirmed: number;
}) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>
        {formatCurrency(estimated)}
        {confirmed > 0 && <span className="text-emerald-600 ml-1">/ {formatCurrency(confirmed)} conf.</span>}
      </span>
    </div>
  );
}
