"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitFeedbackAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FEEDBACK_LABELS, type FeedbackRating } from "@/lib/intelligence";
import { Sparkles } from "lucide-react";

const RATINGS: FeedbackRating[] = [
  "VERY_HELPFUL",
  "HELPFUL",
  "NEUTRAL",
  "NOT_HELPFUL",
  "IRRELEVANT",
];

export function RecommendationFeedbackPanel({ opportunityId }: { opportunityId: string }) {
  const router = useRouter();
  const [selected, setSelected] = useState<FeedbackRating | null>(null);
  const [impact, setImpact] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(rating: FeedbackRating) {
    setLoading(true);
    setSelected(rating);
    const result = await submitFeedbackAction(opportunityId, rating);
    if (result?.impactExplanation) setImpact(result.impactExplanation);
    router.refresh();
    setLoading(false);
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          Rate This Recommendation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Your feedback helps personalize future recommendations. Changes are gradual and explainable.
        </p>
        <div className="flex flex-wrap gap-2">
          {RATINGS.map((rating) => (
            <Button
              key={rating}
              size="sm"
              variant={selected === rating ? "default" : "outline"}
              disabled={loading}
              onClick={() => submit(rating)}
            >
              {FEEDBACK_LABELS[rating]}
            </Button>
          ))}
        </div>
        {impact && (
          <p className="text-sm border-l-2 border-primary pl-3 text-muted-foreground">{impact}</p>
        )}
      </CardContent>
    </Card>
  );
}
