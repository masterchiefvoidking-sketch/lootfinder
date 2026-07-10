import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectDetail, generateScenarios } from "@/lib/services/funding";
import { FundingExportControls } from "@/components/funding/export-controls";
import { DocumentChecklist } from "@/components/funding/document-checklist";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import {
  PROJECT_TYPE_LABELS,
  FUNDING_SOURCE_LABELS,
  VALUE_STATUS_LABELS,
  COMPATIBILITY_LABELS,
  COMPATIBILITY_DISCLAIMER,
} from "@/lib/funding";
import type { FundingSourceType, CompatibilityResult, FundingValueStatus } from "@/generated/prisma/client";
import { ArrowLeft, AlertTriangle, ArrowDown, Calendar, Target } from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: "text-emerald-600",
  ESTIMATED: "text-amber-600",
  USER_ENTERED: "text-blue-600",
  CAN_COMBINE: "text-emerald-600",
  REQUIRES_VERIFICATION: "text-amber-600",
  CANNOT_COMBINE: "text-red-600",
  UNKNOWN: "text-muted-foreground",
};

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getProjectDetail(id);
  if (!detail) notFound();

  const { project, gap, timeline, risks, recommendedStack } = detail;
  const scenarioResult = await generateScenarios(id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <Link href="/funding" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 mb-2">
            <ArrowLeft className="h-4 w-4" /> All Projects
          </Link>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="text-sm text-muted-foreground">
            {PROJECT_TYPE_LABELS[project.projectType]} · {project.location || "No location"}
            · Confidence: {Math.round(project.confidenceScore)}%
          </p>
        </div>
        <FundingExportControls projectId={id} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Project Budget</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(gap.projectBudget)}</div>
            <p className="text-xs text-muted-foreground">confirmed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Confirmed Funding</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{formatCurrency(gap.confirmedFunding)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Remaining Gap</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(gap.remainingGap)}</div>
            <p className="text-xs text-muted-foreground">projection</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Potential Funding</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-amber-600">{formatCurrency(gap.potentialFunding)}</div>
            <p className="text-xs text-muted-foreground">estimated</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Est. Monthly Financing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{formatCurrency(gap.estimatedMonthlyFinancing)}/mo</div>
            <p className="text-xs text-muted-foreground">projection</p>
          </CardContent>
        </Card>
      </div>

      {recommendedStack && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4 w-4" />
              Recommended Funding Stack
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-1 py-2">
              <div className="font-medium">{formatCurrency(recommendedStack.equipmentCost)} Equipment Cost</div>
              <ArrowDown className="h-4 w-4 text-muted-foreground" />
              {recommendedStack.items.map((item) => (
                <div key={item.id} className="w-full max-w-md">
                  <div className="flex items-center justify-between rounded-lg border border-border px-4 py-2 text-sm">
                    <div>
                      <span className="font-medium">{item.fundingSource.name}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        {FUNDING_SOURCE_LABELS[item.fundingSource.sourceType]}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{formatCurrency(item.amount)}</div>
                      <div className={`text-xs ${STATUS_COLORS[item.fundingSource.valueStatus]}`}>
                        {VALUE_STATUS_LABELS[item.fundingSource.valueStatus as FundingValueStatus]}
                      </div>
                      <div className={`text-xs ${STATUS_COLORS[item.compatibility]}`}>
                        {COMPATIBILITY_LABELS[item.compatibility as CompatibilityResult]}
                      </div>
                    </div>
                  </div>
                  <ArrowDown className="h-4 w-4 text-muted-foreground mx-auto my-1" />
                </div>
              ))}
              <div className="font-bold text-lg text-primary">
                Est. Out-of-Pocket: {formatCurrency(recommendedStack.estimatedOutOfPocket)}
              </div>
            </div>
            <p className="text-xs text-muted-foreground italic text-center mt-4">{COMPATIBILITY_DISCLAIMER}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Scenario Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-2 pr-3">Scenario</th>
                    <th className="pb-2 pr-3 text-right">Cash</th>
                    <th className="pb-2 pr-3 text-right">Monthly</th>
                    <th className="pb-2 text-right">Incentives</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarioResult.scenarios.map((s) => (
                    <tr key={s.scenarioType} className="border-b border-border/50">
                      <td className="py-2 pr-3">{s.name}</td>
                      <td className="py-2 pr-3 text-right">{formatCurrency(s.estimatedCashRequired)}</td>
                      <td className="py-2 pr-3 text-right">{formatCurrency(s.estimatedMonthlyCost)}</td>
                      <td className="py-2 text-right">{formatCurrency(s.estimatedIncentives)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
              {scenarioResult.insights.map((insight, i) => (
                <li key={i}>• {insight}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Timeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            {timeline.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add funding sources with deadlines to build a timeline.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {timeline.map((event, i) => (
                  <li key={i} className="flex justify-between gap-2 border-b border-border/50 pb-2">
                    <span>{event.title}</span>
                    <span className="text-muted-foreground shrink-0">
                      {event.date?.toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {project.compatibilityChecks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Compatibility Checks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {project.compatibilityChecks.map((check) => {
              const sourceA = project.fundingSources.find((s) => s.id === check.sourceAId);
              const sourceB = project.fundingSources.find((s) => s.id === check.sourceBId);
              return (
                <div key={check.id} className="flex items-start justify-between gap-2 border-b border-border/50 pb-2">
                  <span>{sourceA?.name} + {sourceB?.name}</span>
                  <div className="text-right">
                    <Badge variant="outline" className={STATUS_COLORS[check.result]}>
                      {COMPATIBILITY_LABELS[check.result]}
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-0.5 max-w-xs">{check.reason}</p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {risks.risks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Risk Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {risks.risks.map((risk, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <Badge variant="outline" className={
                  risk.severity === "high" ? "text-red-600" : risk.severity === "medium" ? "text-amber-600" : ""
                }>
                  {risk.severity}
                </Badge>
                <span>{risk.message}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Funding Roadmap</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {project.roadmaps.map((step) => (
              <li key={step.id} className="flex items-start gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium">
                  {step.stepOrder}
                </span>
                <div>
                  <p className="font-medium">{step.title}</p>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                  <Badge variant="outline" className="mt-1 text-xs">{step.status}</Badge>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <DocumentChecklist documents={project.documents} />

      {project.fundingSources.some((s) => s.opportunityId) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Linked Opportunities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {project.fundingSources.filter((s) => s.opportunity).map((s) => (
              <Link key={s.id} href={`/opportunities/${s.opportunityId}`} className="flex justify-between hover:text-primary">
                <span>{s.opportunity!.title}</span>
                <span>{formatCurrency(s.amount)}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
