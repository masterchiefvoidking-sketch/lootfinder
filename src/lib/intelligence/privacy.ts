import type {
  LearnedPreferencesData,
  IntelligenceSettingsData,
  InteractionSignal,
} from "./types";
import { DEFAULT_PREFERENCES, DEFAULT_SETTINGS } from "./types";
import { parseWeightedMap, stringifyWeightedMap } from "./preferences";

export interface LearningExport {
  version: 1;
  exportedAt: string;
  dataClassification: {
    userProvided: string[];
    observedInteractions: string[];
    systemRecommendations: string[];
  };
  settings: IntelligenceSettingsData;
  preferences: LearnedPreferencesData;
  interactionCount: number;
  outcomeCount: number;
  feedbackCount: number;
  goals: unknown[];
  interactions?: unknown[];
  outcomes?: unknown[];
  feedback?: unknown[];
}

export function buildLearningExport(data: {
  settings: IntelligenceSettingsData;
  preferences: LearnedPreferencesData;
  interactionCount: number;
  outcomeCount: number;
  feedbackCount: number;
  goals: unknown[];
  includeHistory?: boolean;
  interactions?: unknown[];
  outcomes?: unknown[];
  feedback?: unknown[];
}): LearningExport {
  const exportData: LearningExport = {
    version: 1,
    exportedAt: new Date().toISOString(),
    dataClassification: {
      userProvided: [
        "Intelligence settings (exclusions, disabled signals)",
        "Custom goals and targets",
        "Explicit preference overrides on import",
      ],
      observedInteractions: [
        "Interaction events (opens, saves, dismissals)",
        "Outcome records (applied, won, lost)",
        "Time spent reviewing",
        "Recommendation feedback ratings",
      ],
      systemRecommendations: [
        "Learned category and source weights",
        "Inferred value range and effort preferences",
        "Adaptive ranking boosts",
      ],
    },
    settings: data.settings,
    preferences: data.preferences,
    interactionCount: data.interactionCount,
    outcomeCount: data.outcomeCount,
    feedbackCount: data.feedbackCount,
    goals: data.goals,
  };

  if (data.includeHistory) {
    exportData.interactions = data.interactions;
    exportData.outcomes = data.outcomes;
    exportData.feedback = data.feedback;
  }

  return exportData;
}

export function parseLearningImport(json: string): {
  preferences?: Partial<LearnedPreferencesData>;
  settings?: Partial<IntelligenceSettingsData>;
  error?: string;
} {
  try {
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== "object") {
      return { error: "Invalid import format" };
    }
    if (parsed.version !== 1) {
      return { error: "Unsupported export version" };
    }
    return {
      preferences: parsed.preferences as Partial<LearnedPreferencesData>,
      settings: parsed.settings as Partial<IntelligenceSettingsData>,
    };
  } catch {
    return { error: "Could not parse JSON" };
  }
}

export function resetPreferences(): LearnedPreferencesData {
  return { ...DEFAULT_PREFERENCES, favoriteCategories: {}, favoriteSources: {} };
}

export function resetSettings(): IntelligenceSettingsData {
  return { ...DEFAULT_SETTINGS };
}

export function mergeImportedPreferences(
  current: LearnedPreferencesData,
  imported: Partial<LearnedPreferencesData>
): LearnedPreferencesData {
  return {
    ...current,
    ...imported,
    favoriteCategories: imported.favoriteCategories ?? current.favoriteCategories,
    favoriteSources: imported.favoriteSources ?? current.favoriteSources,
    preferredIndustries: imported.preferredIndustries ?? current.preferredIndustries,
    preferredFundingTypes: imported.preferredFundingTypes ?? current.preferredFundingTypes,
    preferredDealTypes: imported.preferredDealTypes ?? current.preferredDealTypes,
    preferredReviewTimes: imported.preferredReviewTimes ?? current.preferredReviewTimes,
  };
}

export function isSignalDisabled(
  signal: InteractionSignal,
  settings: IntelligenceSettingsData
): boolean {
  return settings.disabledSignals.includes(signal);
}

export function parseSettingsFromDb(row: {
  learningEnabled: boolean;
  learningPaused: boolean;
  disabledSignals: string;
  excludedCategories: string;
  excludedSourceIds: string;
}): IntelligenceSettingsData {
  return {
    learningEnabled: row.learningEnabled,
    learningPaused: row.learningPaused,
    disabledSignals: safeParseArray(row.disabledSignals) as InteractionSignal[],
    excludedCategories: safeParseArray(row.excludedCategories) as IntelligenceSettingsData["excludedCategories"],
    excludedSourceIds: safeParseArray(row.excludedSourceIds),
  };
}

export function parsePreferencesFromDb(row: {
  favoriteCategories: string;
  favoriteSources: string;
  preferredValueMin: number;
  preferredValueMax: number;
  preferredPaperworkLevel: LearnedPreferencesData["preferredPaperworkLevel"];
  preferredContractLevel: LearnedPreferencesData["preferredContractLevel"];
  preferredGeographicArea: string;
  preferredIndustries: string;
  preferredFundingTypes: string;
  preferredDealTypes: string;
  preferredReminderFrequency: LearnedPreferencesData["preferredReminderFrequency"];
  preferredReviewTimes: string;
  preferredEffortLevel: LearnedPreferencesData["preferredEffortLevel"];
}): LearnedPreferencesData {
  return {
    favoriteCategories: parseWeightedMap(row.favoriteCategories),
    favoriteSources: parseWeightedMap(row.favoriteSources),
    preferredValueMin: row.preferredValueMin,
    preferredValueMax: row.preferredValueMax,
    preferredPaperworkLevel: row.preferredPaperworkLevel,
    preferredContractLevel: row.preferredContractLevel,
    preferredGeographicArea: row.preferredGeographicArea,
    preferredIndustries: safeParseArray(row.preferredIndustries),
    preferredFundingTypes: safeParseArray(row.preferredFundingTypes),
    preferredDealTypes: safeParseArray(row.preferredDealTypes),
    preferredReminderFrequency: row.preferredReminderFrequency,
    preferredReviewTimes: safeParseArray(row.preferredReviewTimes),
    preferredEffortLevel: row.preferredEffortLevel,
  };
}

export function preferencesToDb(prefs: LearnedPreferencesData) {
  return {
    favoriteCategories: stringifyWeightedMap(prefs.favoriteCategories),
    favoriteSources: stringifyWeightedMap(prefs.favoriteSources),
    preferredValueMin: prefs.preferredValueMin,
    preferredValueMax: prefs.preferredValueMax,
    preferredPaperworkLevel: prefs.preferredPaperworkLevel,
    preferredContractLevel: prefs.preferredContractLevel,
    preferredGeographicArea: prefs.preferredGeographicArea,
    preferredIndustries: JSON.stringify(prefs.preferredIndustries),
    preferredFundingTypes: JSON.stringify(prefs.preferredFundingTypes),
    preferredDealTypes: JSON.stringify(prefs.preferredDealTypes),
    preferredReminderFrequency: prefs.preferredReminderFrequency,
    preferredReviewTimes: JSON.stringify(prefs.preferredReviewTimes),
    preferredEffortLevel: prefs.preferredEffortLevel,
  };
}

export function settingsToDb(settings: IntelligenceSettingsData) {
  return {
    learningEnabled: settings.learningEnabled,
    learningPaused: settings.learningPaused,
    disabledSignals: JSON.stringify(settings.disabledSignals),
    excludedCategories: JSON.stringify(settings.excludedCategories),
    excludedSourceIds: JSON.stringify(settings.excludedSourceIds),
  };
}

function safeParseArray(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
