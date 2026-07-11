import type { ActivityEventCategory } from "./types";

export interface EventTypeDefinition {
  type: string;
  category: ActivityEventCategory;
  titleTemplate: string;
  defaultSeverity: "DEBUG" | "INFO" | "NOTICE" | "WARNING" | "CRITICAL";
  defaultPriority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  renderHints?: string[];
}

function evt(
  type: string,
  category: ActivityEventCategory,
  titleTemplate: string,
  opts?: Partial<Pick<EventTypeDefinition, "defaultSeverity" | "defaultPriority" | "renderHints">>,
): EventTypeDefinition {
  return {
    type,
    category,
    titleTemplate,
    defaultSeverity: opts?.defaultSeverity ?? "INFO",
    defaultPriority: opts?.defaultPriority ?? "NORMAL",
    renderHints: opts?.renderHints,
  };
}

/** Canonical event catalog — single registry for all publishers. */
export const EVENT_CATALOG: EventTypeDefinition[] = [
  // Discovery
  evt("discovery.opportunity.created", "DISCOVERY", "Opportunity created: {title}"),
  evt("discovery.opportunity.imported", "DISCOVERY", "Opportunity imported"),
  evt("discovery.opportunity.edited", "DISCOVERY", "Opportunity updated"),
  evt("discovery.opportunity.archived", "DISCOVERY", "Opportunity archived"),
  evt("discovery.feed.viewed", "DISCOVERY", "Discovery feed viewed", { defaultSeverity: "DEBUG" }),
  evt("discovery.collection.opened", "DISCOVERY", "Collection opened"),
  // Search
  evt("search.executed", "SEARCH", "Search executed"),
  evt("search.saved.created", "SEARCH", "Saved search created"),
  evt("search.saved.executed", "SEARCH", "Saved search executed"),
  evt("search.history.cleared", "SEARCH", "Search history cleared"),
  // Funding
  evt("funding.award.received", "FUNDING", "Funding award received", { defaultPriority: "HIGH", renderHints: ["amount", "status", "deadline", "source"] }),
  evt("funding.application.started", "FUNDING", "Application started"),
  evt("funding.application.submitted", "FUNDING", "Application submitted", { defaultPriority: "HIGH" }),
  evt("funding.application.approved", "FUNDING", "Application approved", { defaultPriority: "URGENT" }),
  evt("funding.application.denied", "FUNDING", "Application denied", { defaultSeverity: "WARNING" }),
  evt("funding.stack.updated", "FUNDING", "Funding stack updated"),
  // Projects
  evt("project.created", "PROJECTS", "Project created"),
  evt("project.task.completed", "PROJECTS", "Task completed"),
  evt("project.milestone.reached", "PROJECTS", "Milestone reached"),
  evt("project.closed", "PROJECTS", "Project closed"),
  // Documents
  evt("document.added", "DOCUMENTS", "Document added"),
  evt("document.removed", "DOCUMENTS", "Document removed"),
  evt("document.uploaded", "DOCUMENTS", "Document uploaded"),
  evt("vault.application.submitted", "DOCUMENTS", "Vault application submitted"),
  // Marketplace
  evt("marketplace.listing.saved", "MARKETPLACE", "Listing saved"),
  evt("marketplace.price.alert", "MARKETPLACE", "Price alert triggered"),
  evt("marketplace.purchase.recorded", "MARKETPLACE", "Purchase recorded"),
  // Automation
  evt("automation.rule.triggered", "AUTOMATION", "Automation rule triggered"),
  evt("automation.check.completed", "AUTOMATION", "Scheduled check completed"),
  evt("automation.approval.requested", "AUTOMATION", "Approval requested"),
  // Verification
  evt("verification.completed", "VERIFICATION", "Verification completed", { renderHints: ["confidence", "claims", "conflicts", "freshness"] }),
  evt("verification.conflict.detected", "VERIFICATION", "Verification conflict detected", { defaultSeverity: "WARNING" }),
  evt("verification.evidence.added", "VERIFICATION", "Evidence added"),
  // Security
  evt("security.access.denied", "SECURITY", "Access denied", { defaultSeverity: "WARNING" }),
  evt("security.export.performed", "SECURITY", "Data export performed"),
  evt("security.deletion.performed", "SECURITY", "Record deleted", { defaultSeverity: "NOTICE" }),
  // Connector
  evt("connector.installed", "CONNECTOR", "Connector installed"),
  evt("connector.sync.completed", "CONNECTOR", "Connector sync completed", { renderHints: ["health", "imported", "errors", "duration"] }),
  evt("connector.sync.failed", "CONNECTOR", "Connector sync failed", { defaultSeverity: "WARNING" }),
  evt("connector.disabled", "CONNECTOR", "Connector disabled"),
  // Financial
  evt("financial.income.recorded", "FINANCIAL", "Income recorded", { renderHints: ["amount"] }),
  evt("financial.savings.recorded", "FINANCIAL", "Savings recorded"),
  evt("financial.roi.updated", "FINANCIAL", "ROI updated"),
  // User / Profile
  evt("user.profile.updated", "PROFILE", "Profile updated"),
  evt("user.preference.changed", "USER", "Preference changed"),
  // System
  evt("system.migration.completed", "SYSTEM", "Migration completed"),
  evt("system.seed.completed", "SYSTEM", "Seed completed"),
  // AI
  evt("ai.analysis.completed", "AI", "AI analysis completed", { renderHints: ["confidence"] }),
  evt("ai.recommendation.generated", "AI", "Recommendation generated"),
  // Radar
  evt("radar.change.detected", "RADAR", "Radar change detected", { defaultPriority: "HIGH" }),
  evt("radar.watchlist.scanned", "RADAR", "Watchlist scanned"),
  // Notification
  evt("notification.published", "NOTIFICATION", "Notification published"),
  evt("notification.read", "NOTIFICATION", "Notification read", { defaultSeverity: "DEBUG" }),
  // Legacy opportunity timeline mappings
  evt("legacy.opportunity.created", "DISCOVERY", "Opportunity created"),
  evt("legacy.opportunity.score_updated", "DISCOVERY", "Score updated"),
  evt("legacy.opportunity.status_changed", "DISCOVERY", "Status changed"),
  evt("legacy.opportunity.document_added", "DOCUMENTS", "Document added"),
  evt("legacy.opportunity.note_added", "DISCOVERY", "Note added"),
  evt("legacy.opportunity.tag_added", "DISCOVERY", "Tag added"),
  evt("legacy.opportunity.checklist_updated", "PROJECTS", "Checklist updated"),
  evt("legacy.opportunity.application_submitted", "FUNDING", "Application submitted", { defaultPriority: "HIGH" }),
  evt("legacy.opportunity.won", "FUNDING", "Opportunity won", { defaultPriority: "URGENT" }),
  evt("legacy.opportunity.reminder_created", "AUTOMATION", "Reminder created"),
  evt("legacy.opportunity.batch_action", "SYSTEM", "Batch action"),
];

const byType = new Map(EVENT_CATALOG.map((e) => [e.type, e]));

export function getEventTypeDefinition(eventType: string): EventTypeDefinition | undefined {
  return byType.get(eventType);
}

export function listEventTypes(category?: ActivityEventCategory): EventTypeDefinition[] {
  if (!category) return [...EVENT_CATALOG];
  return EVENT_CATALOG.filter((e) => e.category === category);
}

export function assertEventTypeRegistered(eventType: string): EventTypeDefinition {
  const def = getEventTypeDefinition(eventType);
  if (!def) throw new Error(`Unknown timeline event type: ${eventType}`);
  return def;
}

export const LEGACY_TIMELINE_TYPE_MAP: Record<string, string> = {
  CREATED: "legacy.opportunity.created",
  IMPORTED: "discovery.opportunity.imported",
  EDITED: "discovery.opportunity.edited",
  SCORE_UPDATED: "legacy.opportunity.score_updated",
  RISK_UPDATED: "legacy.opportunity.score_updated",
  STATUS_CHANGED: "legacy.opportunity.status_changed",
  REMINDER_CREATED: "legacy.opportunity.reminder_created",
  DOCUMENT_ADDED: "legacy.opportunity.document_added",
  APPLICATION_SUBMITTED: "legacy.opportunity.application_submitted",
  WON: "legacy.opportunity.won",
  ARCHIVED: "discovery.opportunity.archived",
  NOTE_ADDED: "legacy.opportunity.note_added",
  TAG_ADDED: "legacy.opportunity.tag_added",
  CHECKLIST_UPDATED: "legacy.opportunity.checklist_updated",
  BATCH_ACTION: "legacy.opportunity.batch_action",
};
