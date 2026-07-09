export type {
  AnalystInput,
  AnalystResult,
  AnalystContext,
  ExecutiveSummary,
  Explainability,
  OpportunityBreakdown,
  CategoryAnalysis,
  ComparisonResult,
  RecommendationAction,
  ConfidenceLevel,
} from "./types";
export { RECOMMENDATION_LABELS } from "./types";
export { analyzeOpportunity, opportunityToAnalystInput } from "./engine";
export { compareOpportunities } from "./comparison";
export { calculateConfidence } from "./confidence";
export { SAFETY_DISCLAIMERS } from "./safety";
