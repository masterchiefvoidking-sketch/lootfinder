import type {
  OpportunityForRanking,
  LearnedPreferencesData,
  IntelligenceSettingsData,
  AdaptiveRankingResult,
  IntelligenceExplanation,
} from "./types";
import { getTopWeighted } from "./preferences";

const EFFORT_ORDER: Record<string, number> = {
  MINIMAL: 1,
  LOW: 2,
  MEDIUM: 3,
  HIGH: 4,
  EXTREME: 5,
};

export interface OutcomeHistory {
  category: string;
  sourceId: string | null;
  outcome: string;
  valueCaptured: number | null;
}

export interface FeedbackSummary {
  category: string;
  positive: number;
  negative: number;
}

export function calculateAdaptiveBoost(
  opp: OpportunityForRanking,
  prefs: LearnedPreferencesData,
  settings: IntelligenceSettingsData,
  outcomes: OutcomeHistory[],
  feedback: FeedbackSummary[]
): AdaptiveRankingResult {
  if (!settings.learningEnabled || settings.learningPaused) {
    return {
      intelligenceScore: Math.round(opp.matchScore * 0.4 + opp.lootScore * 0.6),
      boost: 0,
      explanation: buildExplanation(opp, prefs, outcomes, [], 0, settings),
    };
  }

  if (settings.excludedCategories.includes(opp.category)) {
    return {
      intelligenceScore: 0,
      boost: -100,
      explanation: {
        whyRecommended: ["Category excluded in your intelligence settings"],
        preferencesInfluenced: [],
        pastOutcomesContributed: [],
        wouldBeStronger: ["Remove category from exclusion list if you want to see these"],
        missingInformation: [],
        dataSources: ["user_provided"],
      },
    };
  }

  if (opp.sourceId && settings.excludedSourceIds.includes(opp.sourceId)) {
    return {
      intelligenceScore: 0,
      boost: -100,
      explanation: {
        whyRecommended: ["Source excluded in your intelligence settings"],
        preferencesInfluenced: [],
        pastOutcomesContributed: [],
        wouldBeStronger: [],
        missingInformation: [],
        dataSources: ["user_provided"],
      },
    };
  }

  let boost = 0;
  const preferencesInfluenced: string[] = [];
  const pastOutcomesContributed: string[] = [];

  const catWeight = prefs.favoriteCategories[opp.category] ?? 0;
  if (catWeight > 0) {
    const catBoost = Math.min(15, catWeight * 10);
    boost += catBoost;
    preferencesInfluenced.push(`Favorite category boost (+${catBoost.toFixed(0)}) based on past engagement`);
  }

  if (opp.sourceId) {
    const srcWeight = prefs.favoriteSources[opp.sourceId] ?? 0;
    if (srcWeight > 0) {
      const srcBoost = Math.min(10, srcWeight * 8);
      boost += srcBoost;
      preferencesInfluenced.push(`Preferred source boost (+${srcBoost.toFixed(0)})`);
    }
  }

  if (prefs.preferredValueMin > 0) {
    if (opp.estimatedValue >= prefs.preferredValueMin) {
      boost += 5;
      preferencesInfluenced.push("Matches your learned value range");
    } else {
      boost -= 5;
    }
  }

  if (prefs.preferredEffortLevel) {
    const pref = EFFORT_ORDER[prefs.preferredEffortLevel] ?? 3;
    const oppEff = EFFORT_ORDER[opp.effortLevel] ?? 3;
    if (Math.abs(pref - oppEff) <= 1) {
      boost += 4;
      preferencesInfluenced.push("Effort level aligns with your preferences");
    }
  }

  if (prefs.preferredPaperworkLevel) {
    const pref = EFFORT_ORDER[prefs.preferredPaperworkLevel] ?? 3;
    const oppPaper = EFFORT_ORDER[
      opp.paperworkBurden <= 2 ? "MINIMAL" : opp.paperworkBurden <= 4 ? "LOW" : opp.paperworkBurden <= 6 ? "MEDIUM" : "HIGH"
    ] ?? 3;
    if (oppPaper <= pref) boost += 3;
  }

  const categoryWins = outcomes.filter(
    (o) => o.category === opp.category && ["APPROVED", "COMPLETED", "REDEEMED", "PURCHASED", "WON"].includes(o.outcome)
  ).length;
  const categoryLosses = outcomes.filter(
    (o) => o.category === opp.category && ["DENIED", "IGNORED", "MISSED_DEADLINE"].includes(o.outcome)
  ).length;

  if (categoryWins > 0) {
    const winBoost = Math.min(12, categoryWins * 4);
    boost += winBoost;
    pastOutcomesContributed.push(`${categoryWins} past success(es) in this category (+${winBoost})`);
  }
  if (categoryLosses > categoryWins) {
    boost -= Math.min(8, categoryLosses * 2);
    pastOutcomesContributed.push(`${categoryLosses} past setback(s) in this category`);
  }

  const catFeedback = feedback.find((f) => f.category === opp.category);
  if (catFeedback) {
    if (catFeedback.positive > catFeedback.negative) boost += 5;
    if (catFeedback.negative > catFeedback.positive) boost -= 8;
  }

  boost = Math.max(-25, Math.min(25, boost));

  const base = opp.matchScore * 0.45 + opp.lootScore * 0.55;
  const intelligenceScore = Math.round(Math.max(0, Math.min(100, base + boost)));

  return {
    intelligenceScore,
    boost,
    explanation: buildExplanation(opp, prefs, outcomes, preferencesInfluenced, boost, settings),
  };
}

function buildExplanation(
  opp: OpportunityForRanking,
  prefs: LearnedPreferencesData,
  outcomes: OutcomeHistory[],
  preferencesInfluenced: string[],
  boost: number,
  settings: IntelligenceSettingsData
): IntelligenceExplanation {
  const whyRecommended: string[] = [];
  const wouldBeStronger: string[] = [];
  const missingInformation: string[] = [];
  const pastOutcomesContributed: string[] = [];

  if (boost > 5) whyRecommended.push("Ranks higher based on your learned preferences and past successes");
  if (opp.matchScore >= 75) whyRecommended.push(`Strong profile match (${opp.matchScore}%)`);
  if (opp.lootScore >= 75) whyRecommended.push(`High loot score (${opp.lootScore})`);

  const topCats = getTopWeighted(prefs.favoriteCategories, 3);
  if (topCats.some((c) => c.key === opp.category)) {
    preferencesInfluenced.push(`You frequently engage with ${opp.category.replace(/_/g, " ").toLowerCase()} opportunities`);
  }

  const catOutcomes = outcomes.filter((o) => o.category === opp.category);
  if (catOutcomes.length > 0) {
    pastOutcomesContributed.push(`${catOutcomes.length} recorded outcome(s) in this category`);
  }

  if (!settings.learningEnabled) wouldBeStronger.push("Enable learning to personalize rankings");
  if (Object.keys(prefs.favoriteCategories).length < 3) {
    wouldBeStronger.push("Interact with more opportunities to improve category preferences");
    missingInformation.push("Insufficient interaction history for category preferences");
  }
  if (outcomes.length < 2) {
    wouldBeStronger.push("Record outcomes (won/lost/applied) to improve success-based ranking");
    missingInformation.push("Limited outcome history");
  }

  return {
    whyRecommended,
    preferencesInfluenced,
    pastOutcomesContributed,
    wouldBeStronger,
    missingInformation,
    dataSources: ["observed_interaction", "system_recommendation"],
  };
}

export function sortByIntelligenceScore<T extends { intelligenceScore?: number; profileMatch?: { matchScore: number }; score?: { totalScore: number } }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    const ia = a.intelligenceScore ?? 0;
    const ib = b.intelligenceScore ?? 0;
    if (ib !== ia) return ib - ia;
    const ma = a.profileMatch?.matchScore ?? 0;
    const mb = b.profileMatch?.matchScore ?? 0;
    if (mb !== ma) return mb - ma;
    return (b.score?.totalScore ?? 0) - (a.score?.totalScore ?? 0);
  });
}
