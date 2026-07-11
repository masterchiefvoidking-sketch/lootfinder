import type {
  ProjectType,
  ProjectStatus,
  ProjectPriority,
  ProjectTaskStatus,
  ProjectTaskPriority,
  ProjectOpportunityLinkStatus,
  ProjectRiskSeverity,
  ProjectMilestoneType,
  BudgetLineCategory,
  ProjectReportType,
} from "@/generated/prisma/client";

export type {
  ProjectType,
  ProjectStatus,
  ProjectPriority,
  ProjectTaskStatus,
  ProjectTaskPriority,
  ProjectOpportunityLinkStatus,
  ProjectRiskSeverity,
  ProjectMilestoneType,
  BudgetLineCategory,
  ProjectReportType,
};

export interface BudgetLineInput {
  category: BudgetLineCategory;
  title: string;
  estimatedAmount: number;
  confirmedAmount?: number;
  notes?: string;
}

export interface BudgetSummary {
  estimatedCosts: number;
  confirmedCosts: number;
  quotes: number;
  deposits: number;
  financing: number;
  grants: number;
  rebates: number;
  taxCredits: number;
  outOfPocket: number;
  contingency: number;
  totalEstimated: number;
  totalConfirmed: number;
  variance: number;
}

export interface TaskInput {
  title: string;
  description?: string;
  dueDate?: Date;
  priority?: ProjectTaskPriority;
  status?: ProjectTaskStatus;
  opportunityId?: string;
  projectDocumentId?: string;
}

export interface MilestoneInput {
  title: string;
  description?: string;
  milestoneType: ProjectMilestoneType;
  targetDate?: Date;
}

export interface RiskInput {
  title: string;
  description?: string;
  riskType?: string;
  severity?: ProjectRiskSeverity;
  mitigation?: string;
}

export interface PurchaseInput {
  item: string;
  estimatedCost: number;
  confirmedCost?: number;
  selectedVendor?: string;
  alternativeVendors?: string[];
  listingId?: string;
  warranty?: string;
  deliveryDate?: Date;
  installationDate?: Date;
}

export interface ProgressMetrics {
  budgetCompletion: number;
  taskCompletion: number;
  fundingCompletion: number;
  documentCompletion: number;
  timelineCompletion: number;
  opportunityCompletion: number;
  overallHealth: number;
  healthLabel: string;
}

export interface TimelineEntry {
  id: string;
  title: string;
  date: Date | null;
  type: ProjectMilestoneType | "task" | "deadline";
  status: "upcoming" | "overdue" | "completed";
  source?: string;
}

export interface ProjectDashboardData {
  progress: ProgressMetrics;
  budget: BudgetSummary;
  upcomingDeadlines: TimelineEntry[];
  outstandingTasks: number;
  openRisks: number;
  linkedOpportunities: number;
  estimatedFinancialImpact: number;
  recentActivity: { title: string; description: string; createdAt: Date }[];
}

export interface ReportContent {
  title: string;
  sections: { heading: string; rows: Record<string, string | number>[] }[];
  summary: string;
}

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  BUSINESS_STARTUP: "Start a Business",
  BUSINESS_EXPANSION: "Expand a Business",
  EQUIPMENT_PURCHASE: "Purchase Equipment",
  VEHICLE_PURCHASE: "Purchase a Vehicle",
  FLEET_EXPANSION: "Fleet Expansion",
  HOME_RENOVATION: "Renovate a Home",
  HOME_ADDITION: "Build an Addition",
  ENERGY_EFFICIENCY: "Improve Energy Efficiency",
  SOLAR: "Solar Installation",
  HVAC: "HVAC Upgrade",
  WINDOWS: "Window Replacement",
  ROOF: "Roof Replacement",
  INSULATION: "Insulation Upgrade",
  MANUFACTURING: "Manufacturing",
  TECHNOLOGY: "Technology Upgrade",
  AGRICULTURE: "Agriculture",
  EDUCATION: "Education",
  HEALTHCARE: "Healthcare",
  RESEARCH: "Research",
  COMMERCIAL_PROPERTY: "Commercial Property",
  RESIDENTIAL_PROPERTY: "Residential Property",
  RENTAL_PROPERTY: "Rental Property",
  INVESTMENT_PROPERTY: "Purchase Investment Property",
  RETAIL_LOCATION: "Open a Retail Location",
  PRODUCT_LAUNCH: "Launch a Product",
  CONSTRUCTION: "Construction",
  WORKFORCE_TRAINING: "Workforce Training",
  CUSTOM: "Custom Project",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNING: "Planning",
  ACTIVE: "Active",
  ON_HOLD: "On Hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  ARCHIVED: "Archived",
};

export const TASK_STATUS_LABELS: Record<ProjectTaskStatus, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  WAITING: "Waiting",
  COMPLETED: "Completed",
  BLOCKED: "Blocked",
};

export const OPPORTUNITY_LINK_LABELS: Record<ProjectOpportunityLinkStatus, string> = {
  SUGGESTED: "Suggested",
  ADDED: "Added",
  APPLIED: "Applied",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  COMPLETED: "Completed",
};

export const DEFAULT_RISK_TYPES = [
  "budget_overrun",
  "missed_deadline",
  "missing_documentation",
  "funding_uncertainty",
  "permit_delay",
  "vendor_delay",
  "eligibility_uncertainty",
] as const;

export const PLANNER_DISCLAIMER =
  "Project plans are estimates. Verify all funding, permits, and vendor details independently.";
