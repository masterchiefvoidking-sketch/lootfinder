import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getScoreColor, getScoreLabel, RECOMMENDED_ACTION_LABELS } from "@/lib/scoring";
import type { OpportunityScore } from "@/generated/prisma/client";
import { parseJsonArray } from "@/lib/utils";
import { AlertTriangle, CheckCircle2, TrendingUp, Zap } from "lucide-react";

interface ScoreBreakdownProps {
  score: OpportunityScore;
}

interface AuditData {
  mainReasons?: string[];
  riskWarnings?: string[];
  whyHigh?: string[];
  whyLow?: string[];
  improvements?: string[];
  easeDescription?: string;
  riskPenalties?: { reason: string; points: number }[];
}

function parseAudit(raw: string): AuditData {
  try {
    return JSON.parse(raw) as AuditData;
  } catch {
    return {};
  }
}

const DIMENSIONS = [
  { key: "valueScore", label: "Value Potential" },
  { key: "easeScore", label: "Ease of Action" },
  { key: "matchScore", label: "Eligibility Match" },
  { key: "urgencyScore", label: "Deadline Urgency" },
  { key: "legitimacyScore", label: "Trustworthiness" },
  { key: "locationScore", label: "Location Match" },
  { key: "businessRelevanceScore", label: "Business Relevance" },
  { key: "paperworkScore", label: "Low Paperwork" },
  { key: "burdenScore", label: "Low Contract Burden" },
  { key: "upfrontScore", label: "Low Upfront Cost" },
  { key: "scamScore", label: "Low Scam Risk" },
  { key: "repeatScore", label: "Repeatability" },
] as const;

export function ScoreBreakdown({ score }: ScoreBreakdownProps) {
  const audit = parseAudit(score.auditData);
  const missingData = parseJsonArray(score.missingData);
  const mainReasons = audit.mainReasons ?? [];
  const riskWarnings = audit.riskWarnings ?? [];
  const whyHigh = audit.whyHigh ?? [];
  const whyLow = audit.whyLow ?? [];
  const improvements = audit.improvements ?? [];
  const easeDescription = audit.easeDescription ?? "";
  const band = score.scoreBand || getScoreLabel(score.totalScore);
  const action = score.recommendedAction || "save";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Loot Score</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">Is this actually worth your time?</p>
            </div>
            <div className="text-right shrink-0">
              <div className={`text-3xl font-bold ${getScoreColor(score.totalScore)}`}>{score.totalScore}</div>
              <div className={`text-sm font-medium ${getScoreColor(score.totalScore)}`}>{band}</div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{score.explanation}</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant={action === "act_now" ? "success" : action === "ignore" ? "danger" : "warning"}>
              <Zap className="h-3 w-3 mr-1" />
              {RECOMMENDED_ACTION_LABELS[action] ?? action}
            </Badge>
            {easeDescription && (
              <Badge variant="outline">Effort: {easeDescription}</Badge>
            )}
            {score.riskPenaltyTotal > 0 && (
              <Badge variant="danger">−{score.riskPenaltyTotal} risk penalty</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {mainReasons.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Main Reasons
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm space-y-1">
              {mainReasons.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      {riskWarnings.length > 0 && (
        <Card className="border-red-500/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-red-400">
              <AlertTriangle className="h-4 w-4" /> Risk Warnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-red-400/90 space-y-1">
              {riskWarnings.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Score Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {DIMENSIONS.map(({ key, label }) => {
            const value = score[key as keyof OpportunityScore] as number;
            return (
              <div key={key} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-40 shrink-0">{label}</span>
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${value * 10}%` }} />
                </div>
                <span className="text-xs font-mono w-6 text-right">{value}</span>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {whyHigh.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base text-emerald-400">Why It Scored High</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              {whyHigh.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      {whyLow.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base text-orange-400">Why It Scored Low</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              {whyLow.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      {improvements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> What Would Improve This Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              {improvements.map((m, i) => <li key={i}>{m}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      {missingData.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Missing Info</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-amber-400/80 space-y-1">
              {missingData.map((m, i) => <li key={i}>{m}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
