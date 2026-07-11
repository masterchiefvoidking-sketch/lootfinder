import type { LearnedPreferencesData, WeightedMap, InteractionSignal } from "./types";

const LEARNING_RATE = 0.15;
const DECAY = 0.95;

export function parseWeightedMap(json: string): WeightedMap {
  try {
    const parsed = JSON.parse(json);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

export function stringifyWeightedMap(map: WeightedMap): string {
  return JSON.stringify(map);
}

export function bumpWeight(map: WeightedMap, key: string, amount = 1): WeightedMap {
  const next = { ...map };
  next[key] = (next[key] ?? 0) * DECAY + amount * LEARNING_RATE;
  return next;
}

export function penalizeWeight(map: WeightedMap, key: string, amount = 1): WeightedMap {
  const next = { ...map };
  next[key] = Math.max(0, (next[key] ?? 0) - amount * LEARNING_RATE);
  return next;
}

export interface InteractionContext {
  category?: string;
  sourceId?: string;
  sourceName?: string;
  estimatedValue?: number;
  effortLevel?: string;
  paperworkBurden?: number;
  contractBurden?: number;
  locationLimits?: string;
  timeSpentSeconds?: number;
  feedbackRating?: string;
}

export function applyInteractionToPreferences(
  prefs: LearnedPreferencesData,
  signal: InteractionSignal,
  ctx: InteractionContext
): LearnedPreferencesData {
  const positive = ["OPENED", "SAVED", "APPLICATION_STARTED", "APPLICATION_COMPLETED", "WON", "CATEGORY_SELECTED"];
  const negative = ["IGNORED", "DISMISSED", "LOST"];

  const next = { ...prefs, favoriteCategories: { ...prefs.favoriteCategories }, favoriteSources: { ...prefs.favoriteSources } };

  if (ctx.category) {
    if (positive.includes(signal)) next.favoriteCategories = bumpWeight(next.favoriteCategories, ctx.category);
    if (negative.includes(signal)) next.favoriteCategories = penalizeWeight(next.favoriteCategories, ctx.category);
  }

  if (ctx.sourceId) {
    if (positive.includes(signal)) next.favoriteSources = bumpWeight(next.favoriteSources, ctx.sourceId);
    if (negative.includes(signal)) next.favoriteSources = penalizeWeight(next.favoriteSources, ctx.sourceId);
  }

  if (ctx.estimatedValue != null && positive.includes(signal)) {
    const vals = Object.values(next.favoriteCategories);
    const count = vals.length || 1;
    const avg = next.preferredValueMin > 0 ? (next.preferredValueMin + next.preferredValueMax) / 2 : ctx.estimatedValue;
    const newAvg = avg * (1 - LEARNING_RATE) + ctx.estimatedValue * LEARNING_RATE;
    next.preferredValueMin = Math.max(0, newAvg * 0.5);
    next.preferredValueMax = newAvg * 2;
  }

  if (ctx.paperworkBurden != null && positive.includes(signal)) {
    next.preferredPaperworkLevel = burdenToEffort(ctx.paperworkBurden);
  }

  if (ctx.contractBurden != null && positive.includes(signal)) {
    next.preferredContractLevel = burdenToEffort(ctx.contractBurden);
  }

  if (ctx.locationLimits && positive.includes(signal) && ctx.locationLimits.length > 3) {
    next.preferredGeographicArea = ctx.locationLimits.slice(0, 100);
  }

  if (ctx.effortLevel && positive.includes(signal)) {
    next.preferredEffortLevel = ctx.effortLevel as LearnedPreferencesData["preferredEffortLevel"];
  }

  if (ctx.feedbackRating === "NOT_HELPFUL" || ctx.feedbackRating === "IRRELEVANT") {
    if (ctx.category) next.favoriteCategories = penalizeWeight(next.favoriteCategories, ctx.category, 2);
  }
  if (ctx.feedbackRating === "VERY_HELPFUL" || ctx.feedbackRating === "HELPFUL") {
    if (ctx.category) next.favoriteCategories = bumpWeight(next.favoriteCategories, ctx.category, 2);
  }

  return next;
}

function burdenToEffort(burden: number): "MINIMAL" | "LOW" | "MEDIUM" | "HIGH" | "EXTREME" {
  if (burden <= 2) return "MINIMAL";
  if (burden <= 4) return "LOW";
  if (burden <= 6) return "MEDIUM";
  if (burden <= 8) return "HIGH";
  return "EXTREME";
}

export function getTopWeighted(map: WeightedMap, limit = 5): { key: string; weight: number }[] {
  return Object.entries(map)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([key, weight]) => ({ key, weight }));
}
