import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getMatchBadgeVariant, getMatchLabelColor } from "@/lib/matching";
import type { ProfileMatchResult } from "@/lib/matching";
import { AlertCircle, CheckCircle2, Lightbulb, XCircle } from "lucide-react";

interface MatchBreakdownProps {
  match: ProfileMatchResult;
  profileName?: string;
}

export function MatchBreakdown({ match, profileName }: MatchBreakdownProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Profile Match</CardTitle>
          <div className="text-right">
            <div className={`text-2xl font-bold ${getMatchLabelColor(match.matchLabel)}`}>
              {match.matchScore}%
            </div>
            <Badge variant={getMatchBadgeVariant(match.matchLabel)}>{match.matchLabel}</Badge>
          </div>
        </div>
        {profileName && (
          <p className="text-xs text-muted-foreground">Matched against: {profileName}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {match.whyMatches.length > 0 && (
          <div>
            <p className="font-medium flex items-center gap-1.5 text-green-400 mb-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Why it matches
            </p>
            <ul className="space-y-1 text-muted-foreground">
              {match.whyMatches.map((reason) => (
                <li key={reason} className="flex gap-2">
                  <span className="text-green-400">+</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {match.whyNotMatches.length > 0 && (
          <div>
            <p className="font-medium flex items-center gap-1.5 text-orange-400 mb-1.5">
              <XCircle className="h-3.5 w-3.5" />
              Why it may not match
            </p>
            <ul className="space-y-1 text-muted-foreground">
              {match.whyNotMatches.map((reason) => (
                <li key={reason} className="flex gap-2">
                  <span className="text-orange-400">−</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {match.missingProfileInfo.length > 0 && (
          <div>
            <p className="font-medium flex items-center gap-1.5 text-yellow-400 mb-1.5">
              <AlertCircle className="h-3.5 w-3.5" />
              Missing profile info
            </p>
            <div className="flex flex-wrap gap-1">
              {match.missingProfileInfo.map((field) => (
                <Badge key={field} variant="outline" className="text-xs">
                  {field}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {match.suggestedUpdates.length > 0 && (
          <div>
            <p className="font-medium flex items-center gap-1.5 text-primary mb-1.5">
              <Lightbulb className="h-3.5 w-3.5" />
              Suggested profile updates
            </p>
            <ul className="space-y-1 text-muted-foreground text-xs">
              {match.suggestedUpdates.map((tip) => (
                <li key={tip}>• {tip}</li>
              ))}
            </ul>
          </div>
        )}

        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            Dimension breakdown
          </summary>
          <div className="mt-2 space-y-1">
            {match.dimensions.map((d) => (
              <div key={d.dimension} className="flex justify-between gap-2">
                <span>{d.dimension}</span>
                <span>
                  {d.score}/{d.maxScore}
                </span>
              </div>
            ))}
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
