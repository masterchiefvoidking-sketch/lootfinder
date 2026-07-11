import type {
  RadarChangeType,
  ChangeSeverity,
  DigestMode,
  TrendDirection,
  TrendObservationType,
  QuietHoursMode,
} from "@/generated/prisma/client";

export type {
  RadarChangeType,
  ChangeSeverity,
  DigestMode,
  TrendDirection,
  TrendObservationType,
  QuietHoursMode,
};

export interface OpportunitySnapshot {
  title: string;
  estimatedValue: number;
  deadline: string | null;
  eligibility: string;
  summary: string;
  riskLevel: string;
  paperworkBurden: number;
  category: string;
  requirements: string;
}

export interface DetectedChange {
  changeType: RadarChangeType;
  severity: ChangeSeverity;
  field: string;
  label: string;
  beforeValue: string;
  afterValue: string;
  changeAmount?: number;
  impact: string;
  recommendation: string;
}

export interface OpportunityDelta {
  field: string;
  label: string;
  yesterday: string;
  today: string;
  change: string;
  impact: string;
  recommendation: string;
}

export interface AlertPriorityInput {
  lootScore: number;
  profileMatch: number;
  estimatedValue: number;
  deadlineDays: number | null;
  confidence: number;
  projectRelevance: number;
  sourceTrust: number;
  historicalSuccess: number;
  estimatedEffortHours: number;
  goalRelevance: number;
  changeSeverity: ChangeSeverity;
}

export interface AlertPriorityResult {
  score: number;
  factors: Array<{ name: string; score: number; explanation: string }>;
  recommendation: string;
}

export interface RadarRuleDef {
  name: string;
  condition: Record<string, unknown>;
  explanation: string;
}

export interface TrendObservation {
  category: string;
  metric: string;
  direction: TrendDirection;
  observationType: TrendObservationType;
  title: string;
  description: string;
  value: number;
  changePercent: number;
}

export interface DigestContent {
  title: string;
  summary: string;
  events: Array<{ title: string; severity: ChangeSeverity; recommendation: string }>;
  missedCount: number;
  trendCount: number;
}

export interface MissedOpportunity {
  opportunityId: string;
  title: string;
  reason: string;
  expiredAt: Date | null;
  potentialValue: number;
  followUp?: string;
}

export const RADAR_DISCLAIMER =
  "Opportunity Radar surfaces only meaningful changes. Historical trend observations are labeled separately from forecasts.";

export const CHANGE_SEVERITY_ORDER: Record<ChangeSeverity, number> = {
  CRITICAL: 0,
  IMPORTANT: 1,
  USEFUL: 2,
  MINOR: 3,
  INFORMATIONAL: 4,
  IGNORE: 5,
};

export const DEFAULT_WATCHLISTS = [
  { name: "Construction Equipment", category: "TOOLS_EQUIPMENT", description: "Heavy equipment, tools, and machinery deals" },
  { name: "Business Grants", category: "GRANTS", description: "Federal, state, and local business funding" },
  { name: "Contractor Discounts", category: "DISCOUNTS", description: "Trade professional and manufacturer promotions" },
  { name: "Utility Rebates", category: "REBATES", description: "Energy efficiency and utility incentive programs" },
  { name: "Dump Trailers", category: "VEHICLES_TRAILERS", description: "Trailers and hauling equipment" },
  { name: "Ford Trucks", category: "VEHICLES_TRAILERS", description: "Ford F-series and commercial trucks" },
  { name: "Tax Credits", category: "TAX_CREDITS", description: "Federal and state tax credit programs" },
  { name: "Government Programs", category: "LOCAL_PROGRAMS", description: "Official government incentive programs" },
] as const;

export const DEFAULT_RADAR_RULES: RadarRuleDef[] = [
  {
    name: "High value only",
    condition: { minValue: 5000 },
    explanation: "Notify only if estimated value exceeds $5,000",
  },
  {
    name: "Local opportunities",
    condition: { maxDistanceMiles: 100 },
    explanation: "Notify only within 100 miles",
  },
  {
    name: "Low paperwork",
    condition: { maxPaperworkHours: 2 },
    explanation: "Ignore opportunities requiring more than 2 hours of paperwork",
  },
  {
    name: "Verified government only",
    condition: { verifiedOnly: true, categories: ["GRANTS", "LOCAL_PROGRAMS"] },
    explanation: "Watch only verified government programs",
  },
  {
    name: "Business grants in state",
    condition: { categories: ["GRANTS", "BUSINESS_FUNDING"], keywords: ["business"] },
    explanation: "Alert on any new business grant",
  },
];
