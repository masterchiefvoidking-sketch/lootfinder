import type { ScoringInput } from "./types";

export interface RiskPenalty {
  reason: string;
  points: number;
}

export function calculateRiskPenalties(input: ScoringInput): RiskPenalty[] {
  const penalties: RiskPenalty[] = [];

  if (input.requiresUpfrontFee || input.upfrontCost > 50) {
    penalties.push({ reason: "Upfront fee required", points: 15 });
  }
  if (input.hasVagueTerms) {
    penalties.push({ reason: "Unclear terms", points: 8 });
  }
  if (input.requiresHardCreditPull) {
    penalties.push({ reason: "Hard credit pull required", points: 10 });
  }
  if (input.requiresPersonalGuarantee) {
    penalties.push({ reason: "Personal guarantee required", points: 12 });
  }
  if (input.predatoryApr) {
    penalties.push({ reason: "Predatory APR", points: 20 });
  }
  if (input.paperworkBurden >= 8) {
    penalties.push({ reason: "Excessive paperwork", points: 6 });
  }
  if (!input.isOfficialSource && !input.sourceUrl) {
    penalties.push({ reason: "No official link", points: 10 });
  }
  if (!input.isOfficialSource && input.sourceUrl) {
    penalties.push({ reason: "Vague or unofficial source", points: 5 });
  }
  if (input.hasLongContract || input.contractBurden >= 8) {
    penalties.push({ reason: "Contract lock-in", points: 8 });
  }
  if (input.requiresSensitiveInfo) {
    penalties.push({ reason: "Sensitive info requested too early", points: 15 });
  }
  if (input.fakeGrantLanguage) {
    penalties.push({ reason: "Fake grant language", points: 25 });
  }
  if (input.estimatedValue > 50000 && !input.isOfficialSource) {
    penalties.push({ reason: "Unrealistic value claim", points: 12 });
  }
  if (input.hasHiddenSubscription) {
    penalties.push({ reason: "Hidden subscription risk", points: 8 });
  }
  if (input.isDuplicate) {
    penalties.push({ reason: "Duplicate opportunity", points: 5 });
  }

  return penalties;
}

export function totalPenaltyPoints(penalties: RiskPenalty[]): number {
  return penalties.reduce((sum, p) => sum + p.points, 0);
}
