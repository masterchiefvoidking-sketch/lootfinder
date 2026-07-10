import type {
  ProjectType,
  ProjectPriority,
  FundingSourceType,
  FundingValueStatus,
  CompatibilityResult,
  ScenarioType,
  ProjectDocumentType,
  RoadmapStepStatus,
} from "@/generated/prisma/client";

export type {
  ProjectType,
  ProjectPriority,
  FundingSourceType,
  FundingValueStatus,
  CompatibilityResult,
  ScenarioType,
  ProjectDocumentType,
  RoadmapStepStatus,
};

export interface FundingSourceInput {
  id: string;
  sourceType: FundingSourceType;
  name: string;
  amount: number;
  valueStatus: FundingValueStatus;
  cannotCombineWith?: FundingSourceType[];
  applicationDeadline?: Date | null;
  expectedPaymentDate?: Date | null;
  reviewPeriodDays?: number | null;
}

export interface StackItem {
  sourceId: string;
  sourceType: FundingSourceType;
  name: string;
  amount: number;
  valueStatus: FundingValueStatus;
  sortOrder: number;
  compatibility: CompatibilityResult;
  compatibilityNote: string;
}

export interface FundingStackResult {
  equipmentCost: number;
  items: StackItem[];
  estimatedOutOfPocket: number;
  totalIncentives: number;
  confidenceScore: number;
  warnings: string[];
}

export interface GapAnalysis {
  projectBudget: number;
  confirmedFunding: number;
  potentialFunding: number;
  remainingGap: number;
  estimatedMonthlyFinancing: number;
  estimatedCashNeeded: number;
  labels: Record<string, "confirmed" | "estimated" | "projection">;
}

export interface TimelineEvent {
  title: string;
  date: Date | null;
  type: "deadline" | "milestone" | "payment" | "completion";
  status: FundingValueStatus | "confirmed";
  sourceName?: string;
}

export interface RiskItem {
  type: string;
  severity: "low" | "medium" | "high";
  message: string;
  reducesConfidence: number;
}

export interface ScenarioComparison {
  name: string;
  scenarioType: ScenarioType;
  estimatedMonthlyCost: number;
  estimatedCashRequired: number;
  estimatedIncentives: number;
  estimatedProjectCost: number;
  estimatedTimelineDays: number | null;
  sourceIds: string[];
}

export interface RoadmapStep {
  stepOrder: number;
  title: string;
  description: string;
  status: RoadmapStepStatus;
}

export const COMPATIBILITY_DISCLAIMER =
  "Compatibility assessments are preliminary. Users must verify program rules and eligibility with each funding source before combining programs.";

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  BUSINESS_STARTUP: "Business Startup",
  BUSINESS_EXPANSION: "Business Expansion",
  EQUIPMENT_PURCHASE: "Equipment Purchase",
  VEHICLE_PURCHASE: "Vehicle Purchase",
  FLEET_EXPANSION: "Fleet Expansion",
  HOME_RENOVATION: "Home Renovation",
  HOME_ADDITION: "Home Addition",
  ENERGY_EFFICIENCY: "Energy Efficiency",
  SOLAR: "Solar",
  HVAC: "HVAC",
  WINDOWS: "Windows",
  ROOF: "Roof",
  INSULATION: "Insulation",
  MANUFACTURING: "Manufacturing",
  TECHNOLOGY: "Technology",
  AGRICULTURE: "Agriculture",
  EDUCATION: "Education",
  HEALTHCARE: "Healthcare",
  RESEARCH: "Research",
  COMMERCIAL_PROPERTY: "Commercial Property",
  RESIDENTIAL_PROPERTY: "Residential Property",
  RENTAL_PROPERTY: "Rental Property",
  INVESTMENT_PROPERTY: "Investment Property",
  RETAIL_LOCATION: "Retail Location",
  PRODUCT_LAUNCH: "Product Launch",
  CONSTRUCTION: "Construction",
  WORKFORCE_TRAINING: "Workforce Training",
  CUSTOM: "Custom Project",
};

export const FUNDING_SOURCE_LABELS: Record<FundingSourceType, string> = {
  GRANT: "Grant",
  LOW_INTEREST_LOAN: "Low-Interest Loan",
  TAX_CREDIT: "Tax Credit",
  REBATE: "Rebate",
  MANUFACTURER_INCENTIVE: "Manufacturer Incentive",
  UTILITY_INCENTIVE: "Utility Incentive",
  BUSINESS_PROGRAM: "Business Program",
  SCHOLARSHIP: "Scholarship",
  FORGIVABLE_LOAN: "Forgivable Loan",
  CROWDFUNDING: "Crowdfunding",
  OWNER_INVESTMENT: "Owner Investment",
  TRADITIONAL_FINANCING: "Traditional Financing",
  SAVINGS: "Savings",
  OTHER: "Other",
};

export const VALUE_STATUS_LABELS: Record<FundingValueStatus, string> = {
  CONFIRMED: "Confirmed",
  ESTIMATED: "Estimated",
  USER_ENTERED: "User Entered",
};

export const COMPATIBILITY_LABELS: Record<CompatibilityResult, string> = {
  CAN_COMBINE: "Can Combine",
  CANNOT_COMBINE: "Cannot Combine",
  UNKNOWN: "Unknown",
  REQUIRES_VERIFICATION: "Requires Verification",
};

export const SCENARIO_LABELS: Record<ScenarioType, string> = {
  NO_LOAN: "No Loan",
  GRANT_PLUS_LOAN: "Grant + Loan",
  GRANT_PLUS_REBATE: "Grant + Rebate",
  CASH_PURCHASE: "Cash Purchase",
  BUSINESS_FINANCING: "Business Financing",
  HYBRID_FUNDING: "Hybrid Funding",
  CUSTOM: "Custom Scenario",
};

export const DOCUMENT_TYPE_LABELS: Record<ProjectDocumentType, string> = {
  BUSINESS_REGISTRATION: "Business Registration",
  TAX_DOCUMENTS: "Tax Documents",
  PROOF_OF_OWNERSHIP: "Proof of Ownership",
  QUOTES: "Quotes",
  INVOICES: "Invoices",
  PHOTOS: "Photos",
  FINANCIAL_STATEMENTS: "Financial Statements",
  PROJECT_PLAN: "Project Plan",
  PERMITS: "Permits",
  INSURANCE: "Insurance",
  OTHER: "Other",
};

export const DEFAULT_DOCUMENT_CHECKLIST: ProjectDocumentType[] = [
  "QUOTES",
  "PROJECT_PLAN",
  "TAX_DOCUMENTS",
  "FINANCIAL_STATEMENTS",
];

export const GRANT_DOCUMENTS: ProjectDocumentType[] = [
  "BUSINESS_REGISTRATION",
  "TAX_DOCUMENTS",
  "FINANCIAL_STATEMENTS",
  "PROJECT_PLAN",
];

export const ENERGY_DOCUMENTS: ProjectDocumentType[] = [
  "QUOTES",
  "INVOICES",
  "PHOTOS",
  "PERMITS",
];
