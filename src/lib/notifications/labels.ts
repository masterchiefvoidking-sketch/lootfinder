import type {
  NotificationCategory,
  NotificationPriority,
  NotificationType,
} from "@/generated/prisma/client";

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

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  OPPORTUNITY: "Opportunity",
  DEADLINE: "Deadline",
  AUTOMATION: "Automation",
  RADAR: "Radar",
  APPLICATION: "Application",
  PROJECT: "Project",
  DOCUMENT: "Document",
  FUNDING: "Funding",
  FINANCIAL: "Financial",
  CONNECTOR: "Connector",
  VERIFICATION: "Verification",
  SECURITY: "Security",
  APPROVAL: "Approval",
  SYSTEM: "System",
};

export const NOTIFICATION_PRIORITY_LABELS: Record<NotificationPriority, string> = {
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
  INFORMATIONAL: "Info",
};

const LEGACY_TYPE_CATEGORY: Partial<Record<NotificationType, NotificationCategory>> = {
  HIGH_VALUE_FOUND: "OPPORTUNITY",
  LEGENDARY_LOOT: "OPPORTUNITY",
  DEADLINE_SOON: "DEADLINE",
  RISK_DISCOVERED: "OPPORTUNITY",
  SCORE_IMPROVED: "OPPORTUNITY",
  SCORE_DROPPED: "OPPORTUNITY",
  DUPLICATE_FOUND: "OPPORTUNITY",
  SOURCE_NEEDS_REVIEW: "CONNECTOR",
  FOLLOW_UP_DUE: "DEADLINE",
};

const LEGACY_TYPE_PRIORITY: Partial<Record<NotificationType, NotificationPriority>> = {
  LEGENDARY_LOOT: "CRITICAL",
  HIGH_VALUE_FOUND: "HIGH",
  DEADLINE_SOON: "HIGH",
  RISK_DISCOVERED: "HIGH",
  AUTOMATION_FAILED: "HIGH",
  APPROVAL_REQUIRED: "HIGH",
  SECURITY_EVENT: "CRITICAL",
};

export function categoryForType(type: NotificationType): NotificationCategory {
  return LEGACY_TYPE_CATEGORY[type] ?? inferCategoryFromType(type);
}

export function priorityForType(type: NotificationType): NotificationPriority {
  return LEGACY_TYPE_PRIORITY[type] ?? "MEDIUM";
}

function inferCategoryFromType(type: NotificationType): NotificationCategory {
  if (type.startsWith("OPPORTUNITY_")) return "OPPORTUNITY";
  if (type.startsWith("DEADLINE_")) return "DEADLINE";
  if (type.startsWith("AUTOMATION_")) return "AUTOMATION";
  if (type.startsWith("RADAR_")) return "RADAR";
  if (type.startsWith("APPLICATION_")) return "APPLICATION";
  if (type.startsWith("PROJECT_")) return "PROJECT";
  if (type.startsWith("DOCUMENT_")) return "DOCUMENT";
  if (type.startsWith("FUNDING_")) return "FUNDING";
  if (type.startsWith("FINANCIAL_")) return "FINANCIAL";
  if (type.startsWith("CONNECTOR_")) return "CONNECTOR";
  if (type.startsWith("VERIFICATION_")) return "VERIFICATION";
  if (type.startsWith("APPROVAL_")) return "APPROVAL";
  if (type.startsWith("SECURITY_")) return "SECURITY";
  if (type === "REMINDER_DUE") return "DEADLINE";
  if (type === "MARKETPLACE_PRICE_ALERT") return "OPPORTUNITY";
  return "SYSTEM";
}
