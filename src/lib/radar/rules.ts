import type { RadarRuleDef } from "./types";

export interface RuleEvaluationContext {
  estimatedValue: number;
  distanceMiles?: number;
  paperworkHours?: number;
  isVerified?: boolean;
  category?: string;
  keywords?: string[];
  state?: string;
}

export function evaluateRule(
  rule: RadarRuleDef,
  context: RuleEvaluationContext,
): { passes: boolean; reason: string } {
  const c = rule.condition;

  if (c.minValue != null && context.estimatedValue < Number(c.minValue)) {
    return { passes: false, reason: `Value $${context.estimatedValue} below minimum $${c.minValue}` };
  }

  if (c.maxDistanceMiles != null && context.distanceMiles != null) {
    if (context.distanceMiles > Number(c.maxDistanceMiles)) {
      return { passes: false, reason: `Distance ${context.distanceMiles}mi exceeds ${c.maxDistanceMiles}mi limit` };
    }
  }

  if (c.maxPaperworkHours != null && context.paperworkHours != null) {
    if (context.paperworkHours > Number(c.maxPaperworkHours)) {
      return { passes: false, reason: `Paperwork ${context.paperworkHours}h exceeds ${c.maxPaperworkHours}h limit` };
    }
  }

  if (c.verifiedOnly && !context.isVerified) {
    return { passes: false, reason: "Source not verified" };
  }

  if (c.categories && context.category) {
    const cats = c.categories as string[];
    if (!cats.includes(context.category)) {
      return { passes: false, reason: `Category ${context.category} not in watch list` };
    }
  }

  if (c.keywords && context.keywords) {
    const kws = c.keywords as string[];
    const match = kws.some((kw) =>
      context.keywords!.some((ck) => ck.toLowerCase().includes(kw.toLowerCase())),
    );
    if (!match) {
      return { passes: false, reason: "No keyword match" };
    }
  }

  return { passes: true, reason: rule.explanation };
}

export function evaluateAllRules(
  rules: RadarRuleDef[],
  context: RuleEvaluationContext,
): { passes: boolean; failedRules: string[] } {
  const failedRules: string[] = [];
  for (const rule of rules) {
    const result = evaluateRule(rule, context);
    if (!result.passes) failedRules.push(`${rule.name}: ${result.reason}`);
  }
  return { passes: failedRules.length === 0, failedRules };
}
