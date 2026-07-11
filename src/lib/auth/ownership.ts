import { prisma } from "@/lib/prisma";
import { AuthorizationError } from "./authorization";
import { auditDeniedAccess } from "./audit";

async function deny(
  userId: string | undefined,
  action: string,
  targetType: string,
  targetId: string,
  reasonCode: "OWNERSHIP_MISMATCH" | "RESOURCE_UNAVAILABLE" = "RESOURCE_UNAVAILABLE",
) {
  await auditDeniedAccess(userId, action, targetType, targetId, reasonCode);
  throw new AuthorizationError(reasonCode);
}

export async function assertUserOwned(userId: string, recordUserId: string | null | undefined) {
  if (!recordUserId || recordUserId !== userId) {
    await deny(userId, "user.access", "User", userId);
  }
}

export async function assertProfileOwned(userId: string, profileId: string) {
  const profile = await prisma.userProfile.findFirst({
    where: { id: profileId, userId },
    select: { id: true },
  });
  if (!profile) await deny(userId, "profile.access", "UserProfile", profileId);
  return profile;
}

export async function assertOpportunityOwned(userId: string, opportunityId: string) {
  const opp = await prisma.opportunity.findFirst({
    where: { id: opportunityId, userId },
    select: { id: true },
  });
  if (!opp) await deny(userId, "opportunity.access", "Opportunity", opportunityId);
  return opp;
}

export async function assertProjectOwned(userId: string, projectId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true, profileId: true },
  });
  if (!project) await deny(userId, "project.access", "Project", projectId);
  return project;
}

export async function assertProjectTaskOwned(userId: string, taskId: string) {
  const task = await prisma.projectTask.findFirst({
    where: { id: taskId, project: { userId } },
    select: { id: true, projectId: true },
  });
  if (!task) await deny(userId, "project_task.access", "ProjectTask", taskId);
  return task;
}

export async function assertConnectorOwned(userId: string, connectorId: string) {
  const connector = await prisma.connector.findFirst({
    where: { id: connectorId, userId },
    select: { id: true },
  });
  if (!connector) await deny(userId, "connector.access", "Connector", connectorId);
  return connector;
}

export async function assertConnectorExecutionOwned(userId: string, executionId: string) {
  const execution = await prisma.connectorExecution.findFirst({
    where: { id: executionId, userId },
    select: { id: true },
  });
  if (!execution) await deny(userId, "connector_execution.access", "ConnectorExecution", executionId);
  return execution;
}

export async function assertActivityEventOwned(userId: string, eventId: string) {
  const event = await prisma.activityEvent.findFirst({
    where: { id: eventId, userId },
    select: { id: true },
  });
  if (!event) await deny(userId, "timeline.event.access", "ActivityEvent", eventId);
  return event;
}

export async function assertImportDraftOwned(userId: string, draftId: string) {
  const draft = await prisma.importDraft.findFirst({
    where: { id: draftId, userId },
    select: { id: true },
  });
  if (!draft) await deny(userId, "import_draft.access", "ImportDraft", draftId);
  return draft;
}

export async function assertNotificationOwned(userId: string, notificationId: string) {
  const n = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
    select: { id: true },
  });
  if (!n) await deny(userId, "notification.access", "Notification", notificationId);
  return n;
}

export async function assertAutomationRuleOwned(userId: string, ruleId: string) {
  const rule = await prisma.automationRule.findFirst({
    where: { id: ruleId, userId },
    select: { id: true },
  });
  if (!rule) await deny(userId, "automation_rule.access", "AutomationRule", ruleId);
  return rule;
}

/** Alias for automation rule ownership. */
export const assertAutomationOwned = assertAutomationRuleOwned;

export async function assertVaultApplicationOwned(userId: string, applicationId: string) {
  const app = await prisma.vaultApplication.findFirst({
    where: { id: applicationId, profile: { userId } },
    select: { id: true, profileId: true },
  });
  if (!app) await deny(userId, "vault_application.access", "VaultApplication", applicationId);
  return app;
}

export async function assertVaultDocumentOwned(userId: string, documentId: string) {
  const doc = await prisma.vaultDocument.findFirst({
    where: { id: documentId, profile: { userId } },
    select: { id: true, profileId: true },
  });
  if (!doc) await deny(userId, "vault_document.access", "VaultDocument", documentId);
  return doc;
}

/** Alias matching spec naming. */
export const assertDocumentOwned = assertVaultDocumentOwned;

export async function assertDocumentVersionOwned(userId: string, versionId: string) {
  const version = await prisma.documentVersion.findFirst({
    where: { id: versionId, document: { profile: { userId } } },
    select: { id: true, documentId: true },
  });
  if (!version) await deny(userId, "document_version.access", "DocumentVersion", versionId);
  return version;
}

export async function assertWatchlistOwned(userId: string, watchlistId: string) {
  const list = await prisma.radarWatchlist.findFirst({
    where: { id: watchlistId, profile: { userId } },
    select: { id: true, profileId: true },
  });
  if (!list) await deny(userId, "watchlist.access", "RadarWatchlist", watchlistId);
  return list;
}

export async function assertGoalOwned(userId: string, goalId: string) {
  const goal = await prisma.intelligenceGoal.findFirst({
    where: { id: goalId, userId },
    select: { id: true },
  });
  if (!goal) await deny(userId, "goal.access", "IntelligenceGoal", goalId);
  return goal;
}

export async function assertIncomeRecordOwned(userId: string, recordId: string) {
  const record = await prisma.incomeRecord.findFirst({
    where: { id: recordId, profile: { userId } },
    select: { id: true },
  });
  if (!record) await deny(userId, "income_record.access", "IncomeRecord", recordId);
  return record;
}

export async function assertSavingsRecordOwned(userId: string, recordId: string) {
  const record = await prisma.savingsRecord.findFirst({
    where: { id: recordId, profile: { userId } },
    select: { id: true },
  });
  if (!record) await deny(userId, "savings_record.access", "SavingsRecord", recordId);
  return record;
}

/** Legacy OpportunitySavedSearch ownership (read/delete during migration only). */
export async function assertSavedSearchOwned(userId: string, searchId: string) {
  const search = await prisma.opportunitySavedSearch.findFirst({
    where: { id: searchId, profile: { userId } },
    select: { id: true },
  });
  if (!search) await deny(userId, "saved_search.access", "OpportunitySavedSearch", searchId);
  return search;
}

export async function assertCanonicalSavedSearchOwned(userId: string, searchId: string) {
  const search = await prisma.canonicalSavedSearch.findFirst({
    where: { id: searchId, userId },
    select: { id: true },
  });
  if (!search) await deny(userId, "saved_search.access", "CanonicalSavedSearch", searchId);
  return search;
}

export async function assertSearchExecutionOwned(userId: string, executionId: string) {
  const execution = await prisma.searchExecution.findFirst({
    where: { id: executionId, userId },
    select: { id: true },
  });
  if (!execution) await deny(userId, "search_execution.access", "SearchExecution", executionId);
  return execution;
}

export async function opportunityOwnedByUser(userId: string, opportunityId: string): Promise<boolean> {
  const count = await prisma.opportunity.count({ where: { id: opportunityId, userId } });
  return count > 0;
}
