export interface ScoreBand {
  min: number;
  max: number;
  label: string;
  color: string;
  description: string;
}

export const SCORE_BANDS: ScoreBand[] = [
  { min: 90, max: 100, label: "Legendary Loot", color: "text-yellow-300", description: "Exceptional — act if eligible" },
  { min: 75, max: 89, label: "Strong Loot", color: "text-emerald-400", description: "Worth your time" },
  { min: 60, max: 74, label: "Maybe Worth It", color: "text-amber-400", description: "Review details first" },
  { min: 40, max: 59, label: "Low Priority", color: "text-orange-400", description: "Only if highly relevant" },
  { min: 0, max: 39, label: "Skip / Bad Loot", color: "text-red-400", description: "Not worth pursuing" },
];

export function getScoreBand(score: number): ScoreBand {
  const band = SCORE_BANDS.find((b) => score >= b.min && score <= b.max);
  return band ?? SCORE_BANDS[SCORE_BANDS.length - 1];
}

export function getScoreLabel(score: number): string {
  return getScoreBand(score).label;
}

export function getScoreColor(score: number): string {
  return getScoreBand(score).color;
}

export function getRecommendedAction(score: number, hasCriticalRisk: boolean): "act_now" | "save" | "ignore" {
  if (hasCriticalRisk || score < 40) return "ignore";
  if (score >= 75) return "act_now";
  if (score >= 60) return "save";
  return "ignore";
}

export const RECOMMENDED_ACTION_LABELS: Record<string, string> = {
  act_now: "Act Now",
  save: "Save for Later",
  ignore: "Ignore",
};
