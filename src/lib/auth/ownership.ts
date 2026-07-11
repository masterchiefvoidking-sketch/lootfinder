import { prisma } from "@/lib/prisma";
import { AuthError } from "./types";
import { recordSecurityAuditEvent } from "./audit";

async function deny(userId: string | undefined, action: string, targetType: string, targetId: string) {
  await recordSecurityAuditEvent({
    userId,
    action,
    targetType,
    targetId,
    outcome: "denied",
  });
  throw new AuthError("Forbidden", 403);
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
    select: { id: true },
  });
  if (!project) await deny(userId, "project.access", "Project", projectId);
  return project;
}

export async function assertConnectorOwned(userId: string, connectorId: string) {
  const connector = await prisma.connector.findFirst({
    where: { id: connectorId, userId },
    select: { id: true },
  });
  if (!connector) await deny(userId, "connector.access", "Connector", connectorId);
  return connector;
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

export async function assertVaultApplicationOwned(userId: string, applicationId: string) {
  const app = await prisma.vaultApplication.findFirst({
    where: { id: applicationId, profile: { userId } },
    select: { id: true },
  });
  if (!app) await deny(userId, "vault_application.access", "VaultApplication", applicationId);
  return app;
}

export async function assertVaultDocumentOwned(userId: string, documentId: string) {
  const doc = await prisma.vaultDocument.findFirst({
    where: { id: documentId, profile: { userId } },
    select: { id: true },
  });
  if (!doc) await deny(userId, "vault_document.access", "VaultDocument", documentId);
  return doc;
}

export async function opportunityOwnedByUser(userId: string, opportunityId: string): Promise<boolean> {
  const count = await prisma.opportunity.count({ where: { id: opportunityId, userId } });
  return count > 0;
}
