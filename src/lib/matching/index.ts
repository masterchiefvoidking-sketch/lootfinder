export type {
  ProfileForMatching,
  OpportunityForMatching,
  ProfileMatchResult,
  DimensionScore,
  MatchLabel,
} from "./types";
export { getMatchLabel, getMatchLabelColor, getMatchBadgeVariant } from "./labels";
export { calculateProfileMatch, opportunityToMatchingInput } from "./engine";
