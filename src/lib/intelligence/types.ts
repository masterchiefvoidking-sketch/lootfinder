import type { EffortLevel, OpportunityCategory, ReminderRecurrence } from "@/generated/prisma/client";

export type InteractionSignal =
  | "OPENED"
  | "IGNORED"
  | "SAVED"
  | "DISMISSED"
  | "APPLICATION_STARTED"
  | "APPLICATION_COMPLETED"
  | "WON"
  | "LOST"
  | "TIME_SPENT"
  | "CATEGORY_SELECTED"
  | "FEEDBACK_GIVEN";

export type FeedbackRating =
  | "VERY_HELPFUL"
  | "HELPFUL"
  | "NEUTRAL"
  | "NOT_HELPFUL"
  | "IRRELEVANT";

export type OutcomeType =
  | "APPLIED"
  | "APPROVED"
  | "DENIED"
  | "EXPIRED"
  | "MISSED_DEADLINE"
  | "WITHDRAWN"
  | "COMPLETED"
  | "REDEEMED"
  | "PURCHASED"
  | "IGNORED"
  | "CUSTOM";

export interface WeightedMap {
  [key: string]: number;
}

export interface LearnedPreferencesData {
  favoriteCategories: WeightedMap;
  favoriteSources: WeightedMap;
  preferredValueMin: number;
  preferredValueMax: number;
  preferredPaperworkLevel: EffortLevel | null;
  preferredContractLevel: EffortLevel | null;
  preferredGeographicArea: string;
  preferredIndustries: string[];
  preferredFundingTypes: string[];
  preferredDealTypes: string[];
  preferredReminderFrequency: ReminderRecurrence;
  preferredReviewTimes: string[];
  preferredEffortLevel: EffortLevel | null;
}

export interface IntelligenceSettingsData {
  learningEnabled: boolean;
  learningPaused: boolean;
  disabledSignals: InteractionSignal[];
  excludedCategories: OpportunityCategory[];
  excludedSourceIds: string[];
}

export interface OpportunityForRanking {
  id: string;
  category: OpportunityCategory;
  estimatedValue: number;
  effortLevel: EffortLevel;
  paperworkBurden: number;
  contractBurden: number;
  locationLimits: string;
  sourceId: string | null;
  sourceName?: string;
  lootScore: number;
  matchScore: number;
  deadline: Date | null;
}

export interface AdaptiveRankingResult {
  intelligenceScore: number;
  boost: number;
  explanation: IntelligenceExplanation;
}

export interface IntelligenceExplanation {
  whyRecommended: string[];
  preferencesInfluenced: string[];
  pastOutcomesContributed: string[];
  wouldBeStronger: string[];
  missingInformation: string[];
  dataSources: ("user_provided" | "observed_interaction" | "system_recommendation")[];
}

export interface SuccessMetrics {
  applicationSuccessRate: number;
  averageValueObtained: number;
  timeInvestedMinutes: number;
  estimatedReturnPerHour: number;
  averagePaperworkTime: number;
  categorySuccessRates: { category: string; rate: number; count: number }[];
  sourceSuccessRates: { sourceId: string; sourceName: string; rate: number; count: number }[];
  completionRate: number;
  averageResponseTimeDays: number;
  averageDecisionTimeDays: number;
}

export interface IntelligenceDashboard {
  topCategories: { category: string; score: number; wins: number }[];
  topSources: { sourceId: string; name: string; score: number; wins: number }[];
  averageMonthlyValue: number;
  completedOpportunities: number;
  pendingOpportunities: number;
  timeInvestedMinutes: number;
  estimatedValueCaptured: number;
  recentTrends: string[];
  overlookedAreas: string[];
  metrics: SuccessMetrics;
  learningStatus: { enabled: boolean; paused: boolean; eventCount: number };
}

export interface GoalProgress {
  id: string;
  title: string;
  goalType: string;
  targetValue: number | null;
  currentValue: number;
  percent: number;
  period: string;
  isActive: boolean;
}

export const FEEDBACK_LABELS: Record<FeedbackRating, string> = {
  VERY_HELPFUL: "Very Helpful",
  HELPFUL: "Helpful",
  NEUTRAL: "Neutral",
  NOT_HELPFUL: "Not Helpful",
  IRRELEVANT: "Irrelevant",
};

export const OUTCOME_LABELS: Record<OutcomeType, string> = {
  APPLIED: "Applied",
  APPROVED: "Approved",
  DENIED: "Denied",
  EXPIRED: "Expired",
  MISSED_DEADLINE: "Missed Deadline",
  WITHDRAWN: "Withdrawn",
  COMPLETED: "Completed",
  REDEEMED: "Redeemed",
  PURCHASED: "Purchased",
  IGNORED: "Ignored",
  CUSTOM: "Custom",
};

export const DEFAULT_PREFERENCES: LearnedPreferencesData = {
  favoriteCategories: {},
  favoriteSources: {},
  preferredValueMin: 0,
  preferredValueMax: 0,
  preferredPaperworkLevel: null,
  preferredContractLevel: null,
  preferredGeographicArea: "",
  preferredIndustries: [],
  preferredFundingTypes: [],
  preferredDealTypes: [],
  preferredReminderFrequency: "WEEKLY",
  preferredReviewTimes: [],
  preferredEffortLevel: null,
};

export const DEFAULT_SETTINGS: IntelligenceSettingsData = {
  learningEnabled: true,
  learningPaused: false,
  disabledSignals: [],
  excludedCategories: [],
  excludedSourceIds: [],
};
