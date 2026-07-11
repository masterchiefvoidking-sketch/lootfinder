import type { ExecutiveWidgetType, ExecutiveBriefType, ExecutiveReportType, ExecutiveNotificationPriority } from "@/generated/prisma/client";

export type { ExecutiveWidgetType, ExecutiveBriefType, ExecutiveReportType, ExecutiveNotificationPriority };

export interface PriorityFactor {
  name: string;
  score: number;
  weight: number;
  explanation: string;
}

export interface PriorityResult {
  opportunityId: string;
  totalScore: number;
  factors: PriorityFactor[];
  summary: string;
  rankBand?: string;
  version?: string;
}

export interface BriefItem {
  type: string;
  title: string;
  reason: string;
  estimatedValue?: number;
  estimatedMinutes?: number;
  href?: string;
  priority: ExecutiveNotificationPriority;
}

export interface DailyBrief {
  title: string;
  generatedAt: Date;
  items: BriefItem[];
  estimatedPotentialValue: number;
  estimatedTimeRequired: number;
  suggestedPriorities: string[];
}

export interface WeeklyReport {
  title: string;
  period: string;
  newOpportunities: number;
  applicationsSubmitted: number;
  applicationsApproved: number;
  applicationsDenied: number;
  moneySaved: number;
  moneyEarned: number;
  projectsAdvanced: number;
  topSources: { name: string; count: number }[];
  topCategories: { name: string; count: number }[];
  automationActivity: number;
  goalsAchieved: number;
  upcomingPriorities: string[];
}

export interface TimelineEvent {
  id: string;
  title: string;
  date: Date;
  category: "application" | "project" | "marketplace" | "funding" | "document" | "reminder" | "automation" | "calendar" | "financial";
  description?: string;
  href?: string;
}

export interface FinancialSnapshot {
  confirmedValue: number;
  estimatedPipelineValue: number;
  moneySaved: number;
  moneyEarned: number;
  assetsAcquired: number;
  fundingSecured: number;
  roi: number;
  returnPerHour: number;
  activeFundingRequests: number;
  estimatedOutstandingValue: number;
  confirmedMoneyReceived?: number;
  confirmedMoneySaved?: number;
  estimatedPotentialValue?: number;
  awardedNotReceived?: number;
  currency?: string;
  version?: string;
  warnings?: string[];
}

export interface RiskItem {
  id: string;
  title: string;
  severity: ExecutiveNotificationPriority;
  category: string;
  suggestedAction: string;
  href?: string;
}

export interface DecisionItem {
  id: string;
  title: string;
  description: string;
  actionType: string;
  priority: ExecutiveNotificationPriority;
  relatedType: string;
  relatedId: string;
}

export interface FeedItem {
  id: string;
  title: string;
  reason: string;
  source: string;
  confidence: string;
  href?: string;
}

export interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export interface WidgetConfig {
  widgetType: ExecutiveWidgetType;
  title: string;
  sortOrder: number;
  columnSpan: number;
  isVisible: boolean;
}

export const DEFAULT_WIDGETS: WidgetConfig[] = [
  { widgetType: "OPPORTUNITIES_ACTION", title: "Opportunities Requiring Action", sortOrder: 0, columnSpan: 2, isVisible: true },
  { widgetType: "LEGENDARY_LOOT", title: "Legendary Loot", sortOrder: 1, columnSpan: 1, isVisible: true },
  { widgetType: "EXPIRING_WEEK", title: "Expiring This Week", sortOrder: 2, columnSpan: 1, isVisible: true },
  { widgetType: "APPLICATIONS_PROGRESS", title: "Applications in Progress", sortOrder: 3, columnSpan: 1, isVisible: true },
  { widgetType: "FINANCIAL_IMPACT", title: "Estimated Financial Impact", sortOrder: 4, columnSpan: 1, isVisible: true },
  { widgetType: "CONFIRMED_VALUE", title: "Confirmed Value Captured", sortOrder: 5, columnSpan: 1, isVisible: true },
  { widgetType: "ACTIVE_PROJECTS", title: "Active Projects", sortOrder: 6, columnSpan: 1, isVisible: true },
  { widgetType: "FUNDING_PIPELINE", title: "Funding Pipeline", sortOrder: 7, columnSpan: 1, isVisible: true },
  { widgetType: "MARKETPLACE_DEALS", title: "Marketplace Deals", sortOrder: 8, columnSpan: 1, isVisible: true },
  { widgetType: "AUTOMATION_STATUS", title: "Automation Status", sortOrder: 9, columnSpan: 1, isVisible: true },
  { widgetType: "UPCOMING_DEADLINES", title: "Upcoming Deadlines", sortOrder: 10, columnSpan: 1, isVisible: true },
  { widgetType: "SYSTEM_HEALTH", title: "System Health", sortOrder: 11, columnSpan: 1, isVisible: true },
];

export const ECC_DISCLAIMER =
  "Estimates are projections. Confirmed values are verified. No irreversible action occurs without your explicit approval.";
