import type { AutomationRuleDef, OpportunityForRules, RuleEvaluationResult } from "./types";

export function evaluateRule(rule: AutomationRuleDef, opp: OpportunityForRules): RuleEvaluationResult {
  const base = {
    ruleId: rule.id,
    ruleName: rule.name,
    action: rule.action,
    actionValue: rule.actionValue,
  };

  let matched = false;
  let explanation = "";

  switch (rule.trigger) {
    case "SCORE_ABOVE": {
      const threshold = parseInt(rule.triggerValue, 10) || 85;
      matched = opp.totalScore >= threshold;
      explanation = matched
        ? `Score ${opp.totalScore} is above ${threshold}`
        : `Score ${opp.totalScore} below threshold ${threshold}`;
      break;
    }
    case "SCORE_BELOW": {
      const threshold = parseInt(rule.triggerValue, 10) || 40;
      matched = opp.totalScore < threshold;
      explanation = matched ? `Score ${opp.totalScore} is below ${threshold}` : `Score above threshold`;
      break;
    }
    case "DEADLINE_WITHIN_DAYS": {
      const days = parseInt(rule.triggerValue, 10) || 3;
      if (!opp.deadline) {
        explanation = "No deadline set";
        break;
      }
      const daysLeft = (opp.deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
      matched = daysLeft >= 0 && daysLeft <= days;
      explanation = matched
        ? `Deadline in ${Math.ceil(daysLeft)} day(s)`
        : `Deadline not within ${days} days`;
      break;
    }
    case "SCAM_RISK_HIGH": {
      const threshold = parseInt(rule.triggerValue, 10) || 7;
      matched = opp.scamRisk >= threshold;
      explanation = matched ? `Scam risk ${opp.scamRisk} >= ${threshold}` : "Scam risk acceptable";
      break;
    }
    case "CATEGORY_MATCH": {
      const cats = rule.triggerValue.split(",").map((c) => c.trim().toUpperCase());
      matched = cats.includes(opp.category.toUpperCase());
      explanation = matched ? `Category ${opp.category} matches` : "Category does not match";
      break;
    }
    case "EFFORT_ABOVE_TOLERANCE": {
      const order: Record<string, number> = { MINIMAL: 1, LOW: 2, MEDIUM: 3, HIGH: 4, EXTREME: 5 };
      const max = parseInt(rule.triggerValue, 10) || 3;
      matched = (order[opp.effortLevel] ?? 3) > max;
      explanation = matched ? `Effort ${opp.effortLevel} exceeds tolerance` : "Effort within tolerance";
      break;
    }
    case "SOURCE_TRUST_LOW": {
      const lowTrust = ["LOW", "UNVERIFIED"];
      matched = lowTrust.includes(opp.sourceTrustLevel ?? "MEDIUM");
      explanation = matched ? "Source trust is low" : "Source trust acceptable";
      break;
    }
    case "LEGENDARY_LOOT": {
      matched = opp.totalScore >= 90;
      explanation = matched ? `Legendary score: ${opp.totalScore}` : "Not legendary tier";
      break;
    }
    case "RISK_DISCOVERED": {
      matched = opp.riskLevel === "HIGH" || opp.riskLevel === "CRITICAL";
      explanation = matched ? `Risk level: ${opp.riskLevel}` : "No elevated risk";
      break;
    }
    case "DUPLICATE_FOUND": {
      matched = opp.isDuplicate === true;
      explanation = matched ? "Duplicate detected" : "Not a duplicate";
      break;
    }
    default:
      explanation = "Unknown trigger";
  }

  return { ...base, matched, explanation };
}

export function evaluateAllRules(
  rules: AutomationRuleDef[],
  opp: OpportunityForRules
): RuleEvaluationResult[] {
  return rules
    .filter((r) => r.isActive)
    .sort((a, b) => b.priority - a.priority)
    .map((r) => evaluateRule(r, opp))
    .filter((r) => r.matched);
}

export const DEFAULT_RULES: Omit<AutomationRuleDef, "id">[] = [
  {
    name: "Legendary → Watchlist",
    description: "If score is above 90, add to watchlist",
    trigger: "LEGENDARY_LOOT",
    triggerValue: "90",
    action: "ADD_WATCHLIST",
    actionValue: "",
    isActive: true,
    priority: 10,
  },
  {
    name: "High score alert",
    description: "If score is above 85, notify user",
    trigger: "SCORE_ABOVE",
    triggerValue: "85",
    action: "NOTIFY",
    actionValue: "HIGH_VALUE_FOUND",
    isActive: true,
    priority: 8,
  },
  {
    name: "Urgent deadline",
    description: "If deadline within 3 days, mark urgent",
    trigger: "DEADLINE_WITHIN_DAYS",
    triggerValue: "3",
    action: "MARK_URGENT",
    actionValue: "urgent",
    isActive: true,
    priority: 9,
  },
  {
    name: "High scam risk archive",
    description: "If scam risk is high, archive",
    trigger: "SCAM_RISK_HIGH",
    triggerValue: "8",
    action: "ARCHIVE",
    actionValue: "",
    isActive: true,
    priority: 7,
  },
  {
    name: "Grant location match",
    description: "If category is Grant, notify user",
    trigger: "CATEGORY_MATCH",
    triggerValue: "GRANTS",
    action: "NOTIFY",
    actionValue: "HIGH_VALUE_FOUND",
    isActive: false,
    priority: 5,
  },
  {
    name: "Low trust review",
    description: "If source trust is low, require manual review",
    trigger: "SOURCE_TRUST_LOW",
    triggerValue: "",
    action: "REQUIRE_REVIEW",
    actionValue: "",
    isActive: true,
    priority: 6,
  },
];
