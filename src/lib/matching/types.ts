import type { EffortLevel, OpportunityCategory, BusinessStage, CreditComfort } from "@/generated/prisma/client";

export type MatchLabel =
  | "Perfect Fit"
  | "Strong Fit"
  | "Possible Fit"
  | "Weak Fit"
  | "Not a Fit";

export interface ProfileForMatching {
  id?: string;
  name: string;
  profileType: string;
  location: string;
  businessType: string;
  industry: string;
  personalInterests: string[];
  businessInterests: string[];
  equipmentNeeds: string[];
  vehicleNeeds: string[];
  propertyGoals: string;
  homeImprovementNeeds: string[];
  homePropertyGoals: string;
  constructionInterests: string[];
  grantEligibilityTags: string[];
  creditComfort: CreditComfort | string;
  willingnessForms: EffortLevel;
  maxPaperworkTolerance: EffortLevel;
  maxContractTolerance: EffortLevel;
  preferredCategories: OpportunityCategory[];
  excludedCategories: OpportunityCategory[];
  preferredEffortLevel: EffortLevel;
  minimumEstimatedValue: number;
  localRadiusMiles: number;
  businessStage: BusinessStage;
  maxEffortLevel: EffortLevel;
  trades?: string[];
  licenses?: string[];
  statesServed?: string[];
  naicsCodes?: string[];
  certifications?: string[];
  employeeCount?: number | null;
  fleetSize?: number;
  preferredManufacturers?: string[];
  preferredSuppliers?: string[];
  targetProjectSizeMin?: number | null;
  targetProjectSizeMax?: number | null;
}

export interface OpportunityForMatching {
  title: string;
  category: OpportunityCategory;
  summary: string;
  estimatedValue: number;
  effortLevel: EffortLevel;
  locationLimits: string;
  eligibility: string;
  paperworkBurden: number;
  contractBurden: number;
  scamRisk: number;
  riskLevel: string;
  upfrontCost: number;
}

export interface DimensionScore {
  dimension: string;
  score: number;
  maxScore: number;
  note: string;
}

export interface ProfileMatchResult {
  matchScore: number;
  matchLabel: MatchLabel;
  whyMatches: string[];
  whyNotMatches: string[];
  missingProfileInfo: string[];
  suggestedUpdates: string[];
  dimensions: DimensionScore[];
}
