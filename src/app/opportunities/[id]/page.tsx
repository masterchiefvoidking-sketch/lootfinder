import { notFound } from "next/navigation";
import Link from "next/link";
import { getOpportunityById, getOpportunityMatch } from "@/lib/services/opportunity";
import { getActiveProfile } from "@/lib/services/profile";
import { ScoreBreakdown } from "@/components/opportunities/score-breakdown";
import { MatchBreakdown } from "@/components/opportunities/match-breakdown";
import { RiskFlags } from "@/components/opportunities/risk-flags";
import { StatusSelect } from "@/components/saved-loot/status-select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CATEGORY_LABELS, EFFORT_LABELS, RISK_LABELS } from "@/lib/constants";
import { ArrowLeft, ExternalLink, ListChecks, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [opportunity, profileMatch, activeProfile] = await Promise.all([
    getOpportunityById(id),
    getOpportunityMatch(id),
    getActiveProfile(),
  ]);

  if (!opportunity) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-3">
            <h1 className="text-2xl font-bold">{opportunity.title}</h1>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{CATEGORY_LABELS[opportunity.category]}</Badge>
              <Badge variant="outline">{EFFORT_LABELS[opportunity.effortLevel]} effort</Badge>
              <Badge
                variant={
                  opportunity.riskLevel === "LOW"
                    ? "success"
                    : opportunity.riskLevel === "CRITICAL"
                      ? "danger"
                      : "warning"
                }
              >
                {RISK_LABELS[opportunity.riskLevel]} risk
              </Badge>
            </div>
            <p className="text-muted-foreground">{opportunity.summary}</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 text-sm">
              <div>
                <span className="text-muted-foreground">Estimated Value</span>
                <p className="font-medium text-accent">{formatCurrency(opportunity.estimatedValue)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Deadline</span>
                <p className="font-medium">{formatDate(opportunity.deadline)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Upfront Cost</span>
                <p className="font-medium">{formatCurrency(opportunity.upfrontCost)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Source</span>
                {opportunity.sourceUrl ? (
                  <a
                    href={opportunity.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Open source
                  </a>
                ) : (
                  <p className="text-muted-foreground">Not provided</p>
                )}
              </div>
              {opportunity.locationLimits && (
                <div className="sm:col-span-2">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Location
                  </span>
                  <p>{opportunity.locationLimits}</p>
                </div>
              )}
              {opportunity.eligibility && (
                <div className="sm:col-span-2">
                  <span className="text-muted-foreground">Eligibility</span>
                  <p>{opportunity.eligibility}</p>
                </div>
              )}
              {opportunity.recommendedAction && (
                <div className="sm:col-span-2">
                  <span className="text-muted-foreground">Recommended Action</span>
                  <p className="text-primary">{opportunity.recommendedAction}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ListChecks className="h-4 w-4" />
                Action Plan
              </CardTitle>
            </CardHeader>
            <CardContent>
              {opportunity.actionSteps.length === 0 ? (
                <p className="text-sm text-muted-foreground">No action steps generated.</p>
              ) : (
                <ol className="space-y-3">
                  {opportunity.actionSteps.map((step) => (
                    <li key={step.id} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {step.order}
                      </span>
                      <div>
                        <p className="text-sm font-medium">
                          {step.title}
                          {step.isMinimalPath && (
                            <Badge variant="success" className="ml-2 text-[10px]">
                              Minimal effort
                            </Badge>
                          )}
                        </p>
                        {step.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <RiskFlags flags={opportunity.riskFlags} />
        </div>

        <div className="space-y-6">
          {profileMatch && (
            <MatchBreakdown
              match={profileMatch}
              profileName={activeProfile?.name || undefined}
            />
          )}
          {opportunity.score && <ScoreBreakdown score={opportunity.score} />}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Saved Loot Pipeline</CardTitle>
            </CardHeader>
            <CardContent>
              <StatusSelect
                opportunityId={opportunity.id}
                currentStatus={opportunity.savedLoot?.status ?? "NEW"}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
