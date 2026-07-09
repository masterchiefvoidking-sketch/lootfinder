import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getScoreColor, getScoreLabel } from "@/lib/scoring";
import { getMatchBadgeVariant, getMatchLabelColor } from "@/lib/matching";
import type { ProfileMatchResult } from "@/lib/matching";
import { CATEGORY_LABELS, EFFORT_LABELS, RISK_LABELS, STATUS_LABELS } from "@/lib/constants";
import { AlertTriangle, ExternalLink, MapPin } from "lucide-react";
import type { Opportunity, OpportunityScore, RiskFlag, SavedLoot, Source } from "@/generated/prisma/client";

type OpportunityWithRelations = Opportunity & {
  score: OpportunityScore | null;
  riskFlags: RiskFlag[];
  savedLoot: SavedLoot | null;
  source: Source | null;
};

interface OpportunityCardProps {
  opportunity: OpportunityWithRelations;
  profileMatch?: ProfileMatchResult;
}

export function OpportunityCard({ opportunity, profileMatch }: OpportunityCardProps) {
  const score = opportunity.score?.totalScore ?? 0;
  const band = opportunity.score?.scoreBand || getScoreLabel(score);
  const topReason = (() => {
    try {
      const audit = JSON.parse(opportunity.score?.auditData ?? "{}");
      return audit.mainReasons?.[0] as string | undefined;
    } catch {
      return undefined;
    }
  })();
  const hasCriticalRisk = opportunity.riskFlags.some((f) => f.severity === "CRITICAL" || f.severity === "HIGH");

  return (
    <Card className="hover:border-primary/40 transition-colors">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <CardTitle className="text-base leading-tight">
              <Link href={`/opportunities/${opportunity.id}`} className="hover:text-primary transition-colors">
                {opportunity.title}
              </Link>
            </CardTitle>
            <CardDescription className="line-clamp-2">{opportunity.summary}</CardDescription>
          </div>
          <div className="text-right shrink-0">
            <div className={`text-2xl font-bold ${getScoreColor(score)}`}>{score}</div>
            <div className={`text-xs font-medium ${getScoreColor(score)}`}>{band}</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {topReason && (
          <p className="text-xs text-muted-foreground line-clamp-1">{topReason}</p>
        )}

        {profileMatch && profileMatch.whyMatches[0] && (
          <p className={`text-xs line-clamp-1 ${getMatchLabelColor(profileMatch.matchLabel)}`}>
            ✓ {profileMatch.whyMatches[0]}
          </p>
        )}

        {profileMatch && profileMatch.whyNotMatches[0] && (
          <p className="text-xs text-orange-400/80 line-clamp-1">
            ⚠ {profileMatch.whyNotMatches[0]}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">{CATEGORY_LABELS[opportunity.category]}</Badge>
          {profileMatch && (
            <Badge variant={getMatchBadgeVariant(profileMatch.matchLabel)}>
              {profileMatch.matchLabel}
            </Badge>
          )}
          <Badge variant="outline">{EFFORT_LABELS[opportunity.effortLevel]} effort</Badge>
          <Badge variant={opportunity.riskLevel === "LOW" ? "success" : opportunity.riskLevel === "CRITICAL" ? "danger" : "warning"}>
            {RISK_LABELS[opportunity.riskLevel]} risk
          </Badge>
          {opportunity.savedLoot && (
            <Badge variant="outline">{STATUS_LABELS[opportunity.savedLoot.status]}</Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-muted-foreground">Value: </span>
            <span className="font-medium text-accent">{formatCurrency(opportunity.estimatedValue)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Deadline: </span>
            <span>{formatDate(opportunity.deadline)}</span>
          </div>
        </div>

        {opportunity.locationLimits && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            {opportunity.locationLimits}
          </div>
        )}

        {hasCriticalRisk && (
          <div className="flex items-center gap-1.5 text-xs text-red-400">
            <AlertTriangle className="h-3 w-3" />
            {opportunity.riskFlags.length} risk flag{opportunity.riskFlags.length !== 1 ? "s" : ""} detected
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          {opportunity.sourceUrl ? (
            <a
              href={opportunity.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              Source
            </a>
          ) : (
            <span className="text-xs text-muted-foreground">No source link</span>
          )}
          <Link href={`/opportunities/${opportunity.id}`} className="text-xs text-primary hover:underline">
            View details →
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
