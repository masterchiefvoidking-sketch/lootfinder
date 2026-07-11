import type { FeedbackRating } from "./types";
import { FEEDBACK_LABELS } from "./types";

const RATING_WEIGHT: Record<FeedbackRating, number> = {
  VERY_HELPFUL: 2,
  HELPFUL: 1,
  NEUTRAL: 0,
  NOT_HELPFUL: -1,
  IRRELEVANT: -2,
};

export function feedbackWeight(rating: FeedbackRating): number {
  return RATING_WEIGHT[rating];
}

export function isPositiveFeedback(rating: FeedbackRating): boolean {
  return rating === "VERY_HELPFUL" || rating === "HELPFUL";
}

export function isNegativeFeedback(rating: FeedbackRating): boolean {
  return rating === "NOT_HELPFUL" || rating === "IRRELEVANT";
}

export function explainFeedbackImpact(rating: FeedbackRating): string {
  switch (rating) {
    case "VERY_HELPFUL":
      return "We'll boost similar opportunities in this category and source. Your positive signal strengthens future recommendations.";
    case "HELPFUL":
      return "We'll slightly increase ranking for opportunities like this one based on your preference.";
    case "NEUTRAL":
      return "Neutral feedback is recorded but won't significantly change rankings.";
    case "NOT_HELPFUL":
      return "We'll reduce ranking for similar opportunities. Less of this type will appear in your top recommendations.";
    case "IRRELEVANT":
      return "We'll deprioritize this category and source. Irrelevant recommendations will rank lower going forward.";
  }
}

export function summarizeFeedbackByCategory(
  entries: { category: string; rating: FeedbackRating }[]
): { category: string; positive: number; negative: number }[] {
  const map = new Map<string, { positive: number; negative: number }>();
  for (const e of entries) {
    const entry = map.get(e.category) ?? { positive: 0, negative: 0 };
    if (isPositiveFeedback(e.rating)) entry.positive += feedbackWeight(e.rating);
    if (isNegativeFeedback(e.rating)) entry.negative += Math.abs(feedbackWeight(e.rating));
    map.set(e.category, entry);
  }
  return [...map.entries()].map(([category, counts]) => ({ category, ...counts }));
}

export function formatFeedbackLabel(rating: FeedbackRating): string {
  return FEEDBACK_LABELS[rating];
}
