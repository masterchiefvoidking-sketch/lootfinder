import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getScoreColor, getScoreLabel } from "@/lib/scoring";
import type { OpportunityScore } from "@/generated/prisma/client";
import { parseJsonArray } from "@/lib/utils";

interface ScoreBreakdownProps {
  score: OpportunityScore;
}

const DIMENSIONS = [
  { key: "valueScore", label: "Value" },
  { key: "easeScore", label: "Ease" },
  { key: "legitimacyScore", label: "Legitimacy" },
  { key: "urgencyScore", label: "Urgency" },
  { key: "matchScore", label: "Profile Match" },
  { key: "competitionScore", label: "Low Competition" },
  { key: "paperworkScore", label: "Low Paperwork" },
  { key: "burdenScore", label: "Low Contract Burden" },
  { key: "upfrontScore", label: "Low Upfront Cost" },
  { key: "scamScore", label: "Low Scam Risk" },
  { key: "repeatScore", label: "Repeatability" },
] as const;

export function ScoreBreakdown({ score }: ScoreBreakdownProps) {
  const assumptions = parseJsonArray(score.assumptions);
  const missingData = parseJsonArray(score.missingData);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Loot Score</CardTitle>
            <div className="text-right">
              <div className={`text-3xl font-bold ${getScoreColor(score.totalScore)}`}>{score.totalScore}</div>
              <div className="text-sm text-muted-foreground">{getScoreLabel(score.totalScore)}</div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{score.explanation}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Score Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {DIMENSIONS.map(({ key, label }) => {
            const value = score[key];
            return (
              <div key={key} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-36 shrink-0">{label}</span>
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${value * 10}%` }}
                  />
                </div>
                <span className="text-xs font-mono w-6 text-right">{value}</span>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {assumptions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assumptions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              {assumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {missingData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Missing Data</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-amber-400/80 space-y-1">
              {missingData.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
