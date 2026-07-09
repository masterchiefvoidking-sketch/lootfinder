import { describe, it, expect } from "vitest";
import {
  evaluateRule,
  evaluateAllRules,
  DEFAULT_RULES,
  generateDeadlineReminders,
  getFollowUpsForStage,
  validateAutomationAction,
  validateCheckMethod,
  isBlockedAction,
  requiresApproval,
  shouldSuppressNotification,
  buildNotificationForOpportunity,
  detectRefreshReason,
  buildScoreChangeExplanation,
  shouldNotifyScoreChange,
  actionRequiresApproval,
  canAutomateWithoutApproval,
  nextCheckDate,
  getDeadlineReminderDays,
  type AutomationRuleDef,
  type OpportunityForRules,
} from "@/lib/automation";

const baseOpp = (): OpportunityForRules => ({
  id: "opp-1",
  title: "Test Grant",
  category: "GRANTS",
  estimatedValue: 10000,
  effortLevel: "MEDIUM",
  scamRisk: 2,
  riskLevel: "LOW",
  deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
  locationLimits: "Texas",
  sourceId: "src-1",
  sourceTrustLevel: "VERIFIED",
  totalScore: 88,
  pipelineStage: "NEW",
});

const makeRule = (overrides: Partial<AutomationRuleDef>): AutomationRuleDef => ({
  id: "rule-1",
  name: "Test Rule",
  description: "",
  trigger: "SCORE_ABOVE",
  triggerValue: "85",
  action: "NOTIFY",
  actionValue: "HIGH_VALUE_FOUND",
  isActive: true,
  priority: 5,
  ...overrides,
});

describe("Rule triggers", () => {
  it("matches score above threshold", () => {
    const result = evaluateRule(makeRule({ trigger: "SCORE_ABOVE", triggerValue: "85" }), baseOpp());
    expect(result.matched).toBe(true);
  });

  it("matches deadline within days", () => {
    const result = evaluateRule(makeRule({ trigger: "DEADLINE_WITHIN_DAYS", triggerValue: "3" }), baseOpp());
    expect(result.matched).toBe(true);
  });

  it("matches high scam risk", () => {
    const result = evaluateRule(
      makeRule({ trigger: "SCAM_RISK_HIGH", triggerValue: "7" }),
      { ...baseOpp(), scamRisk: 9 }
    );
    expect(result.matched).toBe(true);
  });

  it("matches category", () => {
    const result = evaluateRule(
      makeRule({ trigger: "CATEGORY_MATCH", triggerValue: "GRANTS" }),
      baseOpp()
    );
    expect(result.matched).toBe(true);
  });

  it("evaluates all active rules sorted by priority", () => {
    const rules = DEFAULT_RULES.map((r, i) => ({ ...r, id: `r-${i}` }));
    const matched = evaluateAllRules(rules, { ...baseOpp(), totalScore: 92 });
    expect(matched.length).toBeGreaterThan(0);
  });
});

describe("Reminder generation", () => {
  it("generates deadline reminders at default intervals", () => {
    const deadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const reminders = generateDeadlineReminders("opp-1", "Test", deadline, "GRANTS");
    expect(reminders.length).toBeGreaterThan(0);
    expect(reminders.some((r) => r.daysBefore === 7)).toBe(true);
  });

  it("respects custom reminder days", () => {
    const deadline = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
    const reminders = generateDeadlineReminders("opp-1", "Test", deadline, "GRANTS", [5, 2]);
    expect(reminders.every((r) => [5, 2].includes(r.daysBefore!))).toBe(true);
  });

  it("returns default deadline days", () => {
    expect(getDeadlineReminderDays()).toEqual([7, 3, 1, 0]);
  });
});

describe("Follow-up generator", () => {
  it("generates follow-ups for Interested stage", () => {
    const actions = getFollowUpsForStage("INTERESTED");
    expect(actions.length).toBeGreaterThan(0);
    expect(actions.some((a) => a.title.includes("eligibility"))).toBe(true);
  });

  it("generates applying follow-ups without auto-submit", () => {
    const actions = getFollowUpsForStage("APPLYING");
    expect(actions.some((a) => a.title.includes("Review before submitting"))).toBe(true);
    expect(actions.some((a) => a.description.includes("user submits manually"))).toBe(true);
  });
});

describe("Score refresh", () => {
  it("detects refresh reason from context", () => {
    expect(detectRefreshReason({ previousScore: 80, newScore: 85, deadlineChanged: true })).toBe("DEADLINE_CHANGED");
    expect(detectRefreshReason({ previousScore: 80, newScore: 85, profileChanged: true })).toBe("PROFILE_CHANGED");
  });

  it("builds score change explanation", () => {
    const exp = buildScoreChangeExplanation("VALUE_CHANGED", 70, 85);
    expect(exp).toContain("85");
    expect(exp).toContain("value estimate");
  });

  it("notifies on significant score changes", () => {
    expect(shouldNotifyScoreChange(70, 80).notify).toBe(true);
    expect(shouldNotifyScoreChange(70, 80).type).toBe("SCORE_IMPROVED");
    expect(shouldNotifyScoreChange(80, 70).type).toBe("SCORE_DROPPED");
    expect(shouldNotifyScoreChange(70, 72).notify).toBe(false);
  });
});

describe("Notification suppression", () => {
  it("suppresses duplicate notifications within cooldown", () => {
    const recent = [
      { type: "HIGH_VALUE_FOUND" as const, opportunityId: "opp-1", createdAt: new Date() },
    ];
    const result = shouldSuppressNotification(
      { type: "HIGH_VALUE_FOUND", title: "Test", message: "Test", opportunityId: "opp-1" },
      recent,
      60,
      true
    );
    expect(result.suppress).toBe(true);
  });

  it("allows unique notifications", () => {
    const result = shouldSuppressNotification(
      { type: "DEADLINE_SOON", title: "Test", message: "Test", opportunityId: "opp-2" },
      [],
      60,
      true
    );
    expect(result.suppress).toBe(false);
  });

  it("builds notification content", () => {
    const notif = buildNotificationForOpportunity(baseOpp(), "LEGENDARY_LOOT");
    expect(notif.title).toContain("Legendary");
    expect(notif.opportunityId).toBe("opp-1");
  });
});

describe("Approval gates", () => {
  it("requires approval for sensitive actions", () => {
    expect(actionRequiresApproval("SUBMIT_FORM")).toBe("SUBMIT_FORM");
    expect(actionRequiresApproval("PURCHASE")).toBe("PURCHASE");
    expect(canAutomateWithoutApproval("NOTIFY")).toBe(true);
  });

  it("identifies actions needing approval via safety", () => {
    expect(requiresApproval("APPLY")).toBe(true);
    expect(requiresApproval("REMIND")).toBe(false);
  });
});

describe("Unsafe automation blocking", () => {
  it("blocks forbidden actions", () => {
    expect(isBlockedAction("AUTO_APPLY")).toBe(true);
    expect(isBlockedAction("AUTO_SCRAPE")).toBe(true);
    expect(isBlockedAction("AUTO_SUBMIT_FORM")).toBe(true);
  });

  it("validates safe actions", () => {
    const result = validateAutomationAction("CREATE_REMINDER");
    expect(result.allowed).toBe(true);
    expect(result.blocked).toBe(false);
  });

  it("blocks unsafe actions", () => {
    const result = validateAutomationAction("AUTO_LOGIN");
    expect(result.allowed).toBe(false);
    expect(result.blocked).toBe(true);
  });
});

describe("Source method validation", () => {
  it("blocks scraping", () => {
    const result = validateCheckMethod("SCRAPING");
    expect(result.allowed).toBe(false);
    expect(result.blocked).toBe(true);
    expect(result.reason).toContain("not permitted");
  });

  it("allows RSS feeds", () => {
    const result = validateCheckMethod("RSS_FEED");
    expect(result.allowed).toBe(true);
    expect(result.checkMethod).toBe("RSS_FEED");
  });

  it("allows official API", () => {
    const result = validateCheckMethod("OFFICIAL_API");
    expect(result.allowed).toBe(true);
  });

  it("maps manual import to manual reminder", () => {
    const result = validateCheckMethod("MANUAL_IMPORT");
    expect(result.checkMethod).toBe("MANUAL_REMINDER");
  });
});

describe("Scheduled check creation", () => {
  it("calculates next check dates", () => {
    const daily = nextCheckDate("DAILY");
    const weekly = nextCheckDate("WEEKLY");
    expect(weekly.getTime()).toBeGreaterThan(daily.getTime());
  });

  it("supports custom intervals", () => {
    const custom = nextCheckDate("CUSTOM", new Date(), 14);
    const from = new Date();
    from.setDate(from.getDate() + 14);
    expect(custom.getDate()).toBe(from.getDate());
  });
});

describe("Automation logs explainability", () => {
  it("rule evaluation always includes explanation", () => {
    const result = evaluateRule(makeRule({}), baseOpp());
    expect(result.explanation.length).toBeGreaterThan(0);
  });

  it("blocked actions include reason", () => {
    const result = validateAutomationAction("FAKE_ELIGIBILITY");
    expect(result.reason).toContain("Blocked");
  });
});
