import { notFound } from "next/navigation";
import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { getOpportunityById, getOpportunityMatch } from "@/lib/services/opportunity";
import { getActiveProfile } from "@/lib/services/profile";
import { getRelatedOpportunities, estimateTimeMinutes } from "@/lib/services/command-center";
import { getOrRunAnalysis } from "@/lib/services/analyst";
import { getExplanationForOpportunity, recordInteraction } from "@/lib/services/intelligence";
import { getEvidencePanel } from "@/lib/services/vee";
import { seedChecklistForOpportunity } from "@/lib/services/checklist";
import { AnalystReport } from "@/components/analyst/analyst-report";
import { IntelligenceExplanationCard } from "@/components/intelligence/explanation-card";
import { RecommendationFeedbackPanel } from "@/components/intelligence/feedback-panel";
import { OutcomeRecorder } from "@/components/intelligence/outcome-recorder";
import { ScoreBreakdown } from "@/components/opportunities/score-breakdown";
import { MatchBreakdown } from "@/components/opportunities/match-breakdown";
import { RiskFlags } from "@/components/opportunities/risk-flags";
import { StatusSelect } from "@/components/saved-loot/status-select";
import { MissionChecklist } from "@/components/command-center/mission-checklist";
import { TimelineView } from "@/components/command-center/timeline-view";
import { getOpportunityTimeline } from "@/lib/services/timeline";
import { NotesPanel } from "@/components/command-center/notes-panel";
import { ReminderPanel } from "@/components/command-center/reminder-panel";
import { AttachmentsPanel } from "@/components/command-center/attachments-panel";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { EvidencePanel } from "@/components/vee/evidence-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CATEGORY_LABELS, EFFORT_LABELS, RISK_LABELS, PIPELINE_LABELS } from "@/lib/constants";
import { getScoreColor } from "@/lib/scoring";
import { ArrowLeft, ExternalLink, MapPin, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await resolveUserId();
  const opportunity = await getOpportunityById(id, userId);
  if (!opportunity) notFound();

  if (opportunity.checklistItems.length === 0) {
    await seedChecklistForOpportunity(id);
    const refreshed = await getOpportunityById(id, userId);
    if (refreshed) Object.assign(opportunity, refreshed);
  }

  const [profileMatch, activeProfile, related, analysis, intelligence, evidencePanel, activityTimeline] =
    await Promise.all([
    getOpportunityMatch(id, userId),
    getActiveProfile(userId),
    getRelatedOpportunities(id, opportunity.category, userId),
    getOrRunAnalysis(id),
    getExplanationForOpportunity(id),
    getEvidencePanel(id),
    getOpportunityTimeline(userId, id),
  ]);

  const timelineEvents =
    activityTimeline.length > 0
      ? activityTimeline.map((e) => ({
          id: e.id,
          type: e.eventType,
          description: e.summary || e.title,
          createdAt: e.createdAt,
        }))
      : opportunity.timelineEvents;

  await recordInteraction("OPENED", { opportunityId: id });

  const timeMins = estimateTimeMinutes(opportunity.effortLevel, opportunity.estimatedTimeMinutes);
  const score = opportunity.score?.totalScore ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Command Center
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">{opportunity.title}</h1>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{CATEGORY_LABELS[opportunity.category]}</Badge>
            <Badge variant="outline">
              {PIPELINE_LABELS[opportunity.savedLoot?.status ?? "NEW"]}
            </Badge>
            {opportunity.tags.map((t) => (
              <Badge key={t.id} variant="outline">
                {t.name}
              </Badge>
            ))}
          </div>
        </div>
        <div className="text-right">
          <div className={`text-4xl font-bold ${getScoreColor(score)}`}>{score}</div>
          <p className="text-sm text-muted-foreground">Loot Score</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="pt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div>
                <span className="text-muted-foreground">Estimated Value</span>
                <p className="font-medium text-accent text-lg">{formatCurrency(opportunity.estimatedValue)}</p>
              </div>
              <div>
                <span className="text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Est. Time
                </span>
                <p className="font-medium">{timeMins < 60 ? `${timeMins} min` : `${Math.round(timeMins / 60)}h`}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Deadline</span>
                <p className="font-medium">{formatDate(opportunity.deadline)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Effort</span>
                <p className="font-medium">{EFFORT_LABELS[opportunity.effortLevel]}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-muted-foreground">{opportunity.summary}</p>
              {opportunity.locationLimits && (
                <div>
                  <span className="text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Location
                  </span>
                  <p>{opportunity.locationLimits}</p>
                </div>
              )}
              {opportunity.eligibility && (
                <div>
                  <span className="text-muted-foreground">Eligibility</span>
                  <p>{opportunity.eligibility}</p>
                </div>
              )}
              <div className="flex gap-4">
                <div>
                  <span className="text-muted-foreground">Source</span>
                  {opportunity.sourceUrl ? (
                    <a href={opportunity.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                      <ExternalLink className="h-3 w-3" />
                      {opportunity.source?.name ?? "Open source"}
                    </a>
                  ) : (
                    <p>{opportunity.source?.name ?? "Not provided"}</p>
                  )}
                </div>
                <div>
                  <span className="text-muted-foreground">Risk</span>
                  <p>{RISK_LABELS[opportunity.riskLevel]}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <MissionChecklist opportunityId={id} items={opportunity.checklistItems} />
          <EvidencePanel data={evidencePanel} opportunityId={id} />
          {intelligence && (
            <IntelligenceExplanationCard
              explanation={intelligence.explanation}
              intelligenceScore={intelligence.intelligenceScore}
              boost={intelligence.boost}
            />
          )}
          <RecommendationFeedbackPanel opportunityId={id} />
          <OutcomeRecorder opportunityId={id} />
          <AnalystReport opportunityId={id} analysis={analysis} />
          <NotesPanel opportunityId={id} notes={opportunity.notes} />
          <AttachmentsPanel opportunityId={id} attachments={opportunity.attachments} />
          <TimelineView events={timelineEvents} />
          <RiskFlags flags={opportunity.riskFlags} />

          {related.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Related Opportunities</h2>
                <Link
                  href={`/compare?ids=${[id, ...related.slice(0, 2).map((r) => r.id)].join(",")}`}
                  className="text-xs text-primary hover:underline"
                >
                  Compare →
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {related.map((r) => (
                  <OpportunityCard key={r.id} opportunity={r} compact />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pipeline Status</CardTitle>
            </CardHeader>
            <CardContent>
              <StatusSelect
                opportunityId={opportunity.id}
                currentStatus={opportunity.savedLoot?.status ?? "NEW"}
              />
            </CardContent>
          </Card>

          <ReminderPanel
            opportunityId={id}
            title={opportunity.title}
            reminders={opportunity.reminders}
          />

          {profileMatch && (
            <MatchBreakdown match={profileMatch} profileName={activeProfile?.name || undefined} />
          )}
          {opportunity.score && <ScoreBreakdown score={opportunity.score} />}
        </div>
      </div>
    </div>
  );
}
