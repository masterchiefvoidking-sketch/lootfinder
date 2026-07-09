import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { IntelligenceExplanation } from "@/lib/intelligence";
import { Lightbulb } from "lucide-react";

const SOURCE_LABELS: Record<string, string> = {
  user_provided: "User-provided",
  observed_interaction: "Observed interaction",
  system_recommendation: "System recommendation",
};

export function IntelligenceExplanationCard({
  explanation,
  intelligenceScore,
  boost,
}: {
  explanation: IntelligenceExplanation;
  intelligenceScore: number;
  boost: number;
}) {
  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-primary" />
          Why This Was Recommended
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold text-primary">{intelligenceScore}</span>
          <span className="text-muted-foreground">
            Intelligence score
            {boost !== 0 && (
              <span className={boost > 0 ? " text-emerald-400" : " text-orange-400"}>
                {" "}({boost > 0 ? "+" : ""}{boost} personalization)
              </span>
            )}
          </span>
        </div>

        <ExplanationSection title="Why recommended" items={explanation.whyRecommended} />
        <ExplanationSection title="Preferences influenced" items={explanation.preferencesInfluenced} />
        <ExplanationSection title="Past outcomes" items={explanation.pastOutcomesContributed} />
        <ExplanationSection title="Would be stronger if" items={explanation.wouldBeStronger} />
        <ExplanationSection title="Missing information" items={explanation.missingInformation} />

        <div className="flex flex-wrap gap-1.5 pt-1">
          {explanation.dataSources.map((s) => (
            <Badge key={s} variant="outline" className="text-xs">
              {SOURCE_LABELS[s] ?? s}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ExplanationSection({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="font-medium text-foreground mb-1">{title}</p>
      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
