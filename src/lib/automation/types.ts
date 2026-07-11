import type {
  PipelineStage,
  AutomationRuleTrigger,
  AutomationActionType,
  NotificationType,
  ApprovalType,
  AllowedCheckMethod,
  ScheduleInterval,
  ScoreRefreshReason,
  ReminderType,
} from "@/generated/prisma/client";

export type { AutomationRuleTrigger, AutomationActionType, NotificationType, ApprovalType };

export interface OpportunityForRules {
  id: string;
  title: string;
  category: string;
  estimatedValue: number;
  effortLevel: string;
  scamRisk: number;
  riskLevel: string;
  deadline: Date | null;
  locationLimits: string;
  sourceId: string | null;
  sourceTrustLevel?: string;
  totalScore: number;
  pipelineStage?: PipelineStage;
  isDuplicate?: boolean;
}

export interface AutomationRuleDef {
  id: string;
  name: string;
  description: string;
  trigger: AutomationRuleTrigger;
  triggerValue: string;
  action: AutomationActionType;
  actionValue: string;
  isActive: boolean;
  priority: number;
}

export interface RuleEvaluationResult {
  ruleId: string;
  ruleName: string;
  matched: boolean;
  action: AutomationActionType;
  actionValue: string;
  explanation: string;
}

export interface AutomationEventRecord {
  automationName: string;
  trigger: string;
  action: string;
  opportunityId?: string;
  previousValue: string;
  newValue: string;
  success: boolean;
  blocked: boolean;
  explanation: string;
}

export interface DeadlineReminderSpec {
  daysBefore: number;
  reminderType: ReminderType;
  title: string;
}

export interface FollowUpAction {
  order: number;
  title: string;
  description: string;
}

export interface ScoreRefreshInput {
  opportunityId: string;
  previousScore: number;
  newScore: number;
  reason: ScoreRefreshReason;
  explanation: string;
}

export interface NotificationInput {
  type: NotificationType;
  title: string;
  message: string;
  opportunityId?: string;
  sourceId?: string;
}

export interface ScheduledCheckInput {
  sourceId: string;
  interval: ScheduleInterval;
  checkMethod: AllowedCheckMethod;
  customDays?: number;
}

export interface ApprovalGateInput {
  opportunityId: string;
  type: ApprovalType;
  title: string;
  description: string;
  preparedData?: Record<string, unknown>;
}

export const BLOCKED_AUTOMATION_ACTIONS = [
  "AUTO_APPLY",
  "AUTO_SUBMIT_FORM",
  "AUTO_LOGIN",
  "AUTO_SCRAPE",
  "AUTO_PURCHASE",
  "AUTO_BID",
  "AUTO_SIGN",
  "AUTO_SHARE_PII",
  "FAKE_ELIGIBILITY",
] as const;

export const SAFE_AUTOMATION_ACTIONS = [
  "REMIND",
  "ORGANIZE",
  "RESCORE",
  "CHECK_PERMITTED_FEED",
  "PARSE_APPROVED_IMPORT",
  "MONITOR_APPROVED_SOURCE",
  "PREPARE_DRAFT",
  "GENERATE_CHECKLIST",
  "SUGGEST_ACTION",
  "NOTIFY",
  "CREATE_REMINDER",
] as const;

export const DEFAULT_DEADLINE_REMINDER_DAYS = [7, 3, 1, 0];

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  HIGH_VALUE_FOUND: "High-Value Opportunity",
  LEGENDARY_LOOT: "Legendary Loot Found",
  DEADLINE_SOON: "Deadline Soon",
  RISK_DISCOVERED: "Risk Discovered",
  SCORE_IMPROVED: "Score Improved",
  SCORE_DROPPED: "Score Dropped",
  DUPLICATE_FOUND: "Duplicate Found",
  SOURCE_NEEDS_REVIEW: "Source Needs Review",
  FOLLOW_UP_DUE: "Follow-Up Due",
  OPPORTUNITY_DISCOVERED: "Opportunity Discovered",
  OPPORTUNITY_SCORE_CHANGED: "Score Changed",
  OPPORTUNITY_EXPIRING: "Opportunity Expiring",
  DEADLINE_APPROACHING: "Deadline Approaching",
  AUTOMATION_COMPLETED: "Automation Completed",
  AUTOMATION_FAILED: "Automation Failed",
  AUTOMATION_BLOCKED: "Automation Blocked",
  RADAR_CHANGE_DETECTED: "Radar Change",
  APPLICATION_ACTION_REQUIRED: "Application Action Required",
  APPLICATION_STATUS_CHANGED: "Application Status Changed",
  PROJECT_TASK_DUE: "Project Task Due",
  DOCUMENT_EXPIRING: "Document Expiring",
  FUNDING_STATUS_CHANGED: "Funding Status Changed",
  FINANCIAL_OUTCOME_CONFIRMED: "Financial Outcome",
  CONNECTOR_ATTENTION_REQUIRED: "Connector Attention",
  VERIFICATION_CONFLICT_FOUND: "Verification Conflict",
  APPROVAL_REQUIRED: "Approval Required",
  SECURITY_EVENT: "Security Event",
  SYSTEM_NOTICE: "System Notice",
  REMINDER_DUE: "Reminder Due",
  MARKETPLACE_PRICE_ALERT: "Price Alert",
};

export const APPROVAL_TYPE_LABELS: Record<ApprovalType, string> = {
  APPLY: "Apply for Opportunity",
  SUBMIT_FORM: "Submit Form",
  CONTACT_LENDER: "Contact Lender",
  SHARE_PII: "Share Personal Information",
  ACCEPT_LOAN: "Accept Loan Terms",
  PURCHASE: "Make Purchase",
  BID: "Place Bid",
  SIGN_CONTRACT: "Sign Contract",
};

export const CHECK_METHOD_LABELS: Record<AllowedCheckMethod, string> = {
  OFFICIAL_API: "Official API",
  RSS_FEED: "RSS Feed",
  CSV_DOWNLOAD: "CSV Download",
  EMAIL_NEWSLETTER: "Email / Newsletter Import",
  MANUAL_REMINDER: "Manual Reminder",
  BROWSER_PASTE: "User-Pasted Page Text",
  SAVED_SEARCH_URL: "Saved Search URL Reminder",
};

export const COLLECTION_TO_CHECK_METHOD: Record<string, AllowedCheckMethod | null> = {
  OFFICIAL_API: "OFFICIAL_API",
  RSS_FEED: "RSS_FEED",
  CSV_DOWNLOAD: "CSV_DOWNLOAD",
  EMAIL_NEWSLETTER: "EMAIL_NEWSLETTER",
  MANUAL_IMPORT: "MANUAL_REMINDER",
  BROWSER_PASTE: "BROWSER_PASTE",
  SAVED_SEARCH_URL: "SAVED_SEARCH_URL",
  GOVERNMENT_DATASET: "CSV_DOWNLOAD",
  MANUAL: "MANUAL_REMINDER",
  SCRAPING: null,
};
