import { describe, it, expect } from "vitest";
import {
  applyInteractionToPreferences,
  bumpWeight,
  penalizeWeight,
  getTopWeighted,
  calculateAdaptiveBoost,
  sortByIntelligenceScore,
  calculateSuccessMetrics,
  buildDashboardInsights,
  computeGoalProgress,
  isGoalMet,
  explainFeedbackImpact,
  summarizeFeedbackByCategory,
  feedbackWeight,
  buildLearningExport,
  parseLearningImport,
  resetPreferences,
  resetSettings,
  mergeImportedPreferences,
  isSignalDisabled,
  DEFAULT_PREFERENCES,
  DEFAULT_SETTINGS,
  type OpportunityForRanking,
} from "@/lib/intelligence";

const baseOpp = (): OpportunityForRanking => ({
  id: "opp-1",
  category: "GRANTS",
  estimatedValue: 10000,
  effortLevel: "MEDIUM",
  paperworkBurden: 5,
  contractBurden: 3,
  locationLimits: "Texas",
  sourceId: "src-1",
  sourceName: "Grants.gov",
  lootScore: 80,
  matchScore: 75,
  deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
});

describe("Preference updates", () => {
  it("bumps category weight on positive interactions", () => {
    const prefs = { ...DEFAULT_PREFERENCES };
    const updated = applyInteractionToPreferences(prefs, "SAVED", {
      category: "GRANTS",
      estimatedValue: 10000,
    });
    expect(updated.favoriteCategories.GRANTS).toBeGreaterThan(0);
  });

  it("penalizes category on dismiss", () => {
    const prefs = {
      ...DEFAULT_PREFERENCES,
      favoriteCategories: { GRANTS: 0.5 },
    };
    const updated = applyInteractionToPreferences(prefs, "DISMISSED", { category: "GRANTS" });
    expect(updated.favoriteCategories.GRANTS).toBeLessThan(0.5);
  });

  it("learns value range from engagement", () => {
    const updated = applyInteractionToPreferences(DEFAULT_PREFERENCES, "OPENED", {
      category: "LOANS",
      estimatedValue: 50000,
    });
    expect(updated.preferredValueMin).toBeGreaterThan(0);
    expect(updated.preferredValueMax).toBeGreaterThan(updated.preferredValueMin);
  });

  it("adjusts weights from feedback", () => {
    const prefs = { ...DEFAULT_PREFERENCES, favoriteCategories: { GRANTS: 0.3 } };
    const helpful = applyInteractionToPreferences(prefs, "FEEDBACK_GIVEN", {
      category: "GRANTS",
      feedbackRating: "VERY_HELPFUL",
    });
    expect(helpful.favoriteCategories.GRANTS).toBeGreaterThan(0.3);

    const irrelevant = applyInteractionToPreferences(prefs, "FEEDBACK_GIVEN", {
      category: "GRANTS",
      feedbackRating: "IRRELEVANT",
    });
    expect(irrelevant.favoriteCategories.GRANTS).toBeLessThan(0.3);
  });

  it("returns top weighted entries", () => {
    const map = { GRANTS: 0.8, LOANS: 0.5, REBATES: 0.2 };
    const top = getTopWeighted(map, 2);
    expect(top).toHaveLength(2);
    expect(top[0].key).toBe("GRANTS");
  });

  it("bump and penalize weight helpers work", () => {
    const bumped = bumpWeight({}, "GRANTS");
    expect(bumped.GRANTS).toBeGreaterThan(0);
    const penalized = penalizeWeight({ GRANTS: 0.5 }, "GRANTS");
    expect(penalized.GRANTS).toBeLessThan(0.5);
  });
});

describe("Adaptive ranking", () => {
  it("boosts opportunities matching learned preferences", () => {
    const prefs = {
      ...DEFAULT_PREFERENCES,
      favoriteCategories: { GRANTS: 0.8 },
      favoriteSources: { "src-1": 0.6 },
      preferredValueMin: 5000,
      preferredEffortLevel: "MEDIUM" as const,
    };
    const result = calculateAdaptiveBoost(baseOpp(), prefs, DEFAULT_SETTINGS, [], []);
    expect(result.boost).toBeGreaterThan(0);
    expect(result.intelligenceScore).toBeGreaterThan(0);
    expect(result.explanation.whyRecommended.length).toBeGreaterThan(0);
  });

  it("reduces score for excluded categories", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      excludedCategories: ["GRANTS" as const],
    };
    const result = calculateAdaptiveBoost(baseOpp(), DEFAULT_PREFERENCES, settings, [], []);
    expect(result.boost).toBe(-100);
    expect(result.explanation.dataSources).toContain("user_provided");
  });

  it("incorporates past outcomes", () => {
    const outcomes = [
      { category: "GRANTS", sourceId: "src-1", outcome: "APPROVED", valueCaptured: 10000 },
      { category: "GRANTS", sourceId: "src-1", outcome: "APPROVED", valueCaptured: 5000 },
    ];
    const result = calculateAdaptiveBoost(baseOpp(), DEFAULT_PREFERENCES, DEFAULT_SETTINGS, outcomes, []);
    expect(result.boost).toBeGreaterThan(0);
    expect(result.explanation.pastOutcomesContributed.length).toBeGreaterThan(0);
  });

  it("returns neutral ranking when learning paused", () => {
    const settings = { ...DEFAULT_SETTINGS, learningPaused: true };
    const result = calculateAdaptiveBoost(baseOpp(), DEFAULT_PREFERENCES, settings, [], []);
    expect(result.boost).toBe(0);
  });

  it("sorts by intelligence score", () => {
    const items = [
      { intelligenceScore: 60, profileMatch: { matchScore: 50 }, score: { totalScore: 70 } },
      { intelligenceScore: 85, profileMatch: { matchScore: 40 }, score: { totalScore: 60 } },
      { intelligenceScore: 85, profileMatch: { matchScore: 90 }, score: { totalScore: 50 } },
    ];
    const sorted = sortByIntelligenceScore(items);
    expect(sorted[0].profileMatch?.matchScore).toBe(90);
  });
});

describe("Success metrics", () => {
  it("calculates application success rate", () => {
    const metrics = calculateSuccessMetrics(
      [
        { outcome: "APPLIED", valueCaptured: null, timeInvestedMinutes: 60, createdAt: new Date(), category: "GRANTS", sourceId: "s1" },
        { outcome: "APPROVED", valueCaptured: 5000, timeInvestedMinutes: 120, createdAt: new Date(), category: "GRANTS", sourceId: "s1" },
        { outcome: "DENIED", valueCaptured: null, timeInvestedMinutes: 90, createdAt: new Date(), category: "LOANS", sourceId: "s2" },
      ],
      [
        { type: "OPENED", createdAt: new Date(), opportunityId: "o1" },
        { type: "APPLICATION_STARTED", createdAt: new Date(), opportunityId: "o1" },
      ]
    );
    expect(metrics.applicationSuccessRate).toBeGreaterThanOrEqual(0);
    expect(metrics.timeInvestedMinutes).toBe(270);
    expect(metrics.categorySuccessRates.length).toBeGreaterThan(0);
  });

  it("builds dashboard insights", () => {
    const metrics = calculateSuccessMetrics([], []);
    const { recentTrends, overlookedAreas } = buildDashboardInsights(
      metrics,
      { favoriteCategories: { GRANTS: 0.5 } },
      ["GRANTS", "LOANS", "REBATES"]
    );
    expect(overlookedAreas.some((a) => a.includes("loans"))).toBe(true);
    expect(recentTrends).toBeDefined();
  });
});

describe("Goal tracking", () => {
  const ctx = {
    grantsWonThisMonth: 1,
    applicationsThisWeek: 3,
    savingsCaptured: 750,
    localOpportunitiesEngaged: 4,
    avgPaperworkBurden: 4,
    opportunitiesAboveMinValue: 10,
  };

  it("tracks grant goal progress", () => {
    const progress = computeGoalProgress(
      { id: "g1", goalType: "FIND_GRANT_MONTHLY", title: "Find grant", description: "", targetValue: 1, currentValue: 0, period: "monthly", isActive: true },
      ctx
    );
    expect(progress.currentValue).toBe(1);
    expect(progress.percent).toBe(100);
    expect(isGoalMet(progress as never, ctx)).toBe(true);
  });

  it("tracks application limit goal", () => {
    const progress = computeGoalProgress(
      { id: "g2", goalType: "LIMIT_APPLICATIONS_WEEKLY", title: "Limit apps", description: "", targetValue: 5, currentValue: 0, period: "weekly", isActive: true },
      ctx
    );
    expect(progress.currentValue).toBe(3);
    expect(progress.percent).toBe(60);
  });
});

describe("Feedback processing", () => {
  it("assigns correct weights", () => {
    expect(feedbackWeight("VERY_HELPFUL")).toBe(2);
    expect(feedbackWeight("IRRELEVANT")).toBe(-2);
  });

  it("explains feedback impact", () => {
    expect(explainFeedbackImpact("VERY_HELPFUL")).toContain("boost");
    expect(explainFeedbackImpact("IRRELEVANT")).toContain("deprioritize");
  });

  it("summarizes feedback by category", () => {
    const summary = summarizeFeedbackByCategory([
      { category: "GRANTS", rating: "VERY_HELPFUL" },
      { category: "GRANTS", rating: "NOT_HELPFUL" },
      { category: "LOANS", rating: "HELPFUL" },
    ]);
    const grants = summary.find((s) => s.category === "GRANTS");
    expect(grants?.positive).toBeGreaterThan(0);
    expect(grants?.negative).toBeGreaterThan(0);
  });
});

describe("Privacy controls", () => {
  it("exports learning data with classification", () => {
    const exported = buildLearningExport({
      settings: DEFAULT_SETTINGS,
      preferences: DEFAULT_PREFERENCES,
      interactionCount: 10,
      outcomeCount: 5,
      feedbackCount: 3,
      goals: [],
    });
    expect(exported.version).toBe(1);
    expect(exported.dataClassification.userProvided.length).toBeGreaterThan(0);
    expect(exported.dataClassification.observedInteractions.length).toBeGreaterThan(0);
  });

  it("imports valid preferences", () => {
    const exported = buildLearningExport({
      settings: DEFAULT_SETTINGS,
      preferences: { ...DEFAULT_PREFERENCES, preferredValueMin: 1000 },
      interactionCount: 0,
      outcomeCount: 0,
      feedbackCount: 0,
      goals: [],
    });
    const result = parseLearningImport(JSON.stringify(exported));
    expect(result.error).toBeUndefined();
    expect(result.preferences?.preferredValueMin).toBe(1000);
  });

  it("rejects invalid import", () => {
    const result = parseLearningImport("not json");
    expect(result.error).toBeDefined();
  });

  it("resets preferences and settings", () => {
    const prefs = resetPreferences();
    expect(Object.keys(prefs.favoriteCategories)).toHaveLength(0);
    const settings = resetSettings();
    expect(settings.learningEnabled).toBe(true);
  });

  it("merges imported preferences", () => {
    const merged = mergeImportedPreferences(DEFAULT_PREFERENCES, {
      preferredGeographicArea: "Austin, TX",
    });
    expect(merged.preferredGeographicArea).toBe("Austin, TX");
  });

  it("checks disabled signals", () => {
    const settings = { ...DEFAULT_SETTINGS, disabledSignals: ["OPENED" as const] };
    expect(isSignalDisabled("OPENED", settings)).toBe(true);
    expect(isSignalDisabled("SAVED", settings)).toBe(false);
  });
});

describe("Explainability consistency", () => {
  it("always includes data source classification", () => {
    const result = calculateAdaptiveBoost(baseOpp(), DEFAULT_PREFERENCES, DEFAULT_SETTINGS, [], []);
    expect(result.explanation.dataSources.length).toBeGreaterThan(0);
    expect(Array.isArray(result.explanation.whyRecommended)).toBe(true);
    expect(Array.isArray(result.explanation.missingInformation)).toBe(true);
  });

  it("suggests improvements when data is sparse", () => {
    const result = calculateAdaptiveBoost(baseOpp(), DEFAULT_PREFERENCES, DEFAULT_SETTINGS, [], []);
    expect(result.explanation.wouldBeStronger.length).toBeGreaterThan(0);
  });
});

describe("Outcome recording types", () => {
  it("metrics handle all outcome types", () => {
    const outcomes = [
      "APPLIED", "APPROVED", "DENIED", "EXPIRED", "MISSED_DEADLINE",
      "WITHDRAWN", "COMPLETED", "REDEEMED", "PURCHASED", "IGNORED",
    ].map((outcome) => ({
      outcome,
      valueCaptured: outcome === "APPROVED" ? 1000 : null,
      timeInvestedMinutes: 30,
      createdAt: new Date(),
      category: "GRANTS",
      sourceId: null,
    }));
    const metrics = calculateSuccessMetrics(outcomes, []);
    expect(metrics).toBeDefined();
  });
});
