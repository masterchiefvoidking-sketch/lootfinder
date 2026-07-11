import { prisma } from "@/lib/prisma";
import { assertConnectorOwned } from "@/lib/auth/ownership";
import { PERF_LIMITS, clampLimit } from "@/lib/performance";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import { AuthorizationError } from "@/lib/auth/authorization";
import {
  getConnectorDefinition,
  listConnectorDefinitions,
  assertConnectorExecutionAllowed,
  ConnectorComplianceError,
  type ConnectorDefinition,
} from "./catalog";
import type { CanonicalCollectionMethod } from "./catalog/collection-methods";
import type { ConnectorHealth, ConnectorCredentialState } from "./catalog/schema";
import { CONNECTOR_REGISTRY_VERSION } from "./catalog/schema";
import { getParser } from "./parsers/registry";
import { buildHealthMetrics } from "./health";
import { processFileImport } from "./imports";
import { createImportDraft } from "@/lib/services/import-queue";
import { assertProfileOwned } from "@/lib/auth/ownership";
import type { ConnectorExecutionStatus, HubConnectorStatus } from "@/generated/prisma/client";

function mapCredentialState(def: ConnectorDefinition, hasCredential: boolean): ConnectorCredentialState {
  if (def.credentialPolicy === "NOT_REQUIRED") return "NOT_REQUIRED";
  if (def.credentialPolicy === "BLOCKED_IN_PRODUCTION") return "BLOCKED_IN_PRODUCTION";
  if (hasCredential) return "PLACEHOLDER_ONLY";
  return "NOT_CONFIGURED";
}

function resolveCollectionMethod(def: ConnectorDefinition): CanonicalCollectionMethod {
  return def.collectionMethods[0] ?? "USER_UPLOAD";
}

export async function createConnectorInstallation(
  userId: string,
  connectorKey: string,
  input?: {
    profileId?: string | null;
    displayName?: string;
    configuration?: Record<string, unknown>;
  },
) {
  const def = getConnectorDefinition(connectorKey);
  if (!def) throw new Error(`Unknown connector: ${connectorKey}`);
  if (def.status === "BLOCKED") throw new ConnectorComplianceError("Connector is blocked", "COMPLIANCE_BLOCKED", "PROHIBITED");

  if (input?.profileId) await assertProfileOwned(userId, input.profileId);

  const installation = await prisma.connector.create({
    data: {
      userId,
      profileId: input?.profileId ?? null,
      connectorKey: def.key,
      registryId: def.legacyRegistryId ?? def.key,
      name: input?.displayName ?? def.name,
      version: def.version,
      provider: def.provider,
      category: hubCategoryFromDefinition(def),
      authMethod: def.authentication as never,
      permissions: JSON.stringify(def.capabilities),
      supportedFeatures: JSON.stringify(def.capabilities),
      syncDirection: def.syncDirection as never,
      status: installationStatusFromDefinition(def),
      credentialState: mapCredentialState(def, false),
      config: JSON.stringify(input?.configuration ?? {}),
      isReadOnly: def.status === "MANUAL_ONLY" || def.compliance.requiresManualReview,
      enabled: def.status !== "DISABLED",
    },
  });

  await auditSensitiveMutation(userId, "connector", "connector.install", "Connector", installation.id, {
    connectorKey: def.key,
  });

  return installation;
}

function hubCategoryFromDefinition(def: ConnectorDefinition) {
  if (def.key.includes("csv") || def.key.includes("json")) return "FILE_IMPORT" as const;
  if (def.key.includes("grants") || def.key.includes("government")) return "GOVERNMENT" as const;
  if (def.key.includes("marketplace")) return "MARKETPLACE" as const;
  if (def.key.includes("calendar")) return "PRODUCTIVITY" as const;
  if (def.key.includes("email") || def.key.includes("gmail")) return "EMAIL" as const;
  if (def.key.includes("drive") || def.key.includes("folder")) return "CLOUD_STORAGE" as const;
  if (def.key.includes("quickbooks") || def.key.includes("accounting")) return "ACCOUNTING" as const;
  if (def.key.includes("bank") || def.key.includes("plaid")) return "BANKING" as const;
  return "FILE_IMPORT" as const;
}

function installationStatusFromDefinition(def: ConnectorDefinition): HubConnectorStatus {
  if (def.status === "MOCK") return "INACTIVE";
  if (def.status === "ACTIVE" || def.status === "MANUAL_ONLY") return "ACTIVE";
  if (def.authentication !== "NONE") return "PENDING_AUTH";
  return "INACTIVE";
}

export async function updateConnectorInstallation(
  userId: string,
  id: string,
  input: Partial<{ displayName: string; configuration: Record<string, unknown>; enabled: boolean }>,
) {
  await assertConnectorOwned(userId, id);
  return prisma.connector.update({
    where: { id },
    data: {
      name: input.displayName,
      config: input.configuration ? JSON.stringify(input.configuration) : undefined,
      enabled: input.enabled,
    },
  });
}

export async function getConnectorInstallation(userId: string, id: string) {
  await assertConnectorOwned(userId, id);
  return prisma.connector.findFirstOrThrow({ where: { id, userId } });
}

export async function listConnectorInstallations(
  userId: string,
  opts?: { profileId?: string | null; connectorKey?: string },
) {
  if (opts?.profileId) await assertProfileOwned(userId, opts.profileId);
  return prisma.connector.findMany({
    where: {
      userId,
      ...(opts?.profileId ? { profileId: opts.profileId } : {}),
      ...(opts?.connectorKey ? { connectorKey: opts.connectorKey } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: PERF_LIMITS.connectorInstallations.max,
  });
}

export async function enableConnectorInstallation(userId: string, id: string) {
  await assertConnectorOwned(userId, id);
  const row = await prisma.connector.findFirstOrThrow({ where: { id, userId } });
  const def = getConnectorDefinition(row.connectorKey || row.registryId);
  if (def?.status === "BLOCKED") throw new ConnectorComplianceError("Blocked", "COMPLIANCE_BLOCKED", "PROHIBITED");
  return prisma.connector.update({ where: { id }, data: { enabled: true, status: "ACTIVE" } });
}

export async function disableConnectorInstallation(userId: string, id: string) {
  await assertConnectorOwned(userId, id);
  await auditSensitiveMutation(userId, "connector", "connector.disable", "Connector", id);
  return prisma.connector.update({ where: { id }, data: { enabled: false, status: "DISABLED" } });
}

export async function deleteConnectorInstallation(userId: string, id: string) {
  await assertConnectorOwned(userId, id);
  await auditSensitiveMutation(userId, "delete", "connector.delete", "Connector", id);
  return prisma.connector.delete({ where: { id } });
}

export async function executeConnector(
  userId: string,
  installationId: string,
  opts?: {
    executionType?: "MANUAL_SYNC" | "IMPORT" | "TEST";
    fileContent?: string;
    fileName?: string;
  },
) {
  const installation = await prisma.connector.findFirst({ where: { id: installationId, userId } });
  if (!installation) throw new AuthorizationError("RESOURCE_UNAVAILABLE");
  if (!installation.enabled) throw new Error("Connector installation is disabled");

  const def = getConnectorDefinition(installation.connectorKey || installation.registryId);
  if (!def) throw new Error("Connector definition not found");

  const collectionMethod = resolveCollectionMethod(def);
  const executionType = opts?.executionType ?? "MANUAL_SYNC";

  assertConnectorExecutionAllowed({
    connectorDefinition: def,
    executionType: executionType === "IMPORT" ? "IMPORT" : executionType,
    collectionMethod,
    actor: { userId },
  });

  if (def.parserKey && !getParser(def.parserKey)) {
    throw new Error(`Parser ${def.parserKey} is not registered`);
  }

  const execution = await prisma.connectorExecution.create({
    data: {
      userId,
      connectorInstallationId: installationId,
      connectorKey: def.key,
      connectorVersion: def.version,
      executionType,
      collectionMethod,
      status: "RUNNING",
      complianceStatus: def.compliance.status,
    },
  });

  try {
    let recordsSeen = 0;
    let recordsImported = 0;
    let recordsRejected = 0;
    const recordsDuplicated = 0;

    if (opts?.fileContent && opts?.fileName && (def.key.includes("csv") || def.key.includes("json"))) {
      const rows = processFileImport({ fileName: opts.fileName, fileType: "", content: opts.fileContent });
      recordsSeen = rows.length;
      for (const row of rows.slice(0, 500)) {
        try {
          await createImportDraft(
            {
              title: row.title,
              category: "FREEBIES",
              summary: `Imported via ${def.name}`,
              importMethod: def.key.includes("json") ? "JSON_IMPORT" : "CSV_IMPORT",
              rawPayload: {
                ...row.rawData,
                __SYNTHETIC_DEMO__: def.status === "MOCK",
                connectorKey: def.key,
                executionId: execution.id,
              },
            },
            userId,
          );
          recordsImported++;
        } catch {
          recordsRejected++;
        }
      }
    } else if (def.status === "MOCK") {
      recordsSeen = 1;
      recordsImported = 0;
      recordsRejected = 0;
    } else if (def.status === "MANUAL_ONLY" || def.compliance.status === "APPROVED_MANUAL_ONLY") {
      recordsSeen = 0;
    } else if (def.status === "DISABLED") {
      throw new ConnectorComplianceError("Connector disabled", "CONNECTOR_NOT_FOUND", def.compliance.status);
    } else {
      recordsSeen = 0;
    }

    const completed = await prisma.connectorExecution.update({
      where: { id: execution.id },
      data: {
        status: recordsRejected > 0 && recordsImported === 0 ? "FAILED" : recordsRejected > 0 ? "PARTIAL" : "COMPLETED",
        recordsSeen,
        recordsImported,
        recordsRejected,
        recordsDuplicated,
        completedAt: new Date(),
        executionMetadata: JSON.stringify({ isSynthetic: def.status === "MOCK" }),
      },
    });

    await prisma.connector.update({
      where: { id: installationId },
      data: {
        lastSyncAt: new Date(),
        lastSuccessfulSyncAt: recordsImported > 0 ? new Date() : installation.lastSuccessfulSyncAt,
        lastFailureAt: recordsRejected > 0 && recordsImported === 0 ? new Date() : installation.lastFailureAt,
      },
    });

    const durationMs = completed.completedAt
      ? completed.completedAt.getTime() - execution.startedAt.getTime()
      : 0;
    const { publishConnectorTimelineEvent } = await import("@/lib/timeline/publishers");
    await publishConnectorTimelineEvent({
      userId,
      eventType:
        completed.status === "FAILED" || completed.status === "BLOCKED"
          ? "connector.sync.failed"
          : "connector.sync.completed",
      title: `${def.name} sync ${completed.status.toLowerCase()}`,
      summary: `Imported ${recordsImported} of ${recordsSeen} records`,
      connectorId: installationId,
      deepLink: `/integrations/${installationId}`,
      metadata: {
        health: installation.status,
        imported: recordsImported,
        errors: recordsRejected,
        durationMs,
        executionId: execution.id,
      },
    });

    return completed;
  } catch (err: unknown) {
    const code =
      err instanceof ConnectorComplianceError
        ? err.code
        : "EXECUTION_FAILED";
    const failed = await prisma.connectorExecution.update({
      where: { id: execution.id },
      data: {
        status: code === "COMPLIANCE_BLOCKED" ? "BLOCKED" : "FAILED",
        completedAt: new Date(),
        errorCode: code,
        errorSummary: err instanceof Error ? err.message.slice(0, 200) : "Execution failed",
      },
    });
    const { publishConnectorTimelineEvent } = await import("@/lib/timeline/publishers");
    await publishConnectorTimelineEvent({
      userId,
      eventType: "connector.sync.failed",
      title: `${def.name} sync failed`,
      summary: failed.errorSummary ?? "Connector execution failed",
      connectorId: installationId,
      deepLink: `/integrations/${installationId}`,
      metadata: {
        health: installation.status,
        imported: 0,
        errors: 1,
        durationMs: failed.completedAt
          ? failed.completedAt.getTime() - execution.startedAt.getTime()
          : 0,
        executionId: execution.id,
        errorCode: code,
      },
    }).catch(() => undefined);
    throw err;
  }
}

export async function testConnectorConfiguration(userId: string, installationId: string) {
  return executeConnector(userId, installationId, { executionType: "TEST" });
}

export async function getConnectorHealth(userId: string, installationId: string): Promise<ConnectorHealth> {
  const installation = await prisma.connector.findFirst({ where: { id: installationId, userId } });
  if (!installation) throw new AuthorizationError("RESOURCE_UNAVAILABLE");

  const def = getConnectorDefinition(installation.connectorKey || installation.registryId);
  const lastExec = await prisma.connectorExecution.findFirst({
    where: { connectorInstallationId: installationId },
    orderBy: { startedAt: "desc" },
  });

  const failures = await prisma.connectorExecution.count({
    where: {
      connectorInstallationId: installationId,
      status: { in: ["FAILED", "BLOCKED"] },
      startedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    },
  });

  if (def?.status === "MOCK") {
    return {
      status: "MOCK",
      score: null,
      configurationValid: true,
      complianceValid: true,
      credentialValid: true,
      adapterAvailable: false,
      lastExecutionStatus: lastExec?.status ?? null,
      lastSuccessfulAt: installation.lastSuccessfulSyncAt,
      consecutiveFailures: failures,
      freshnessStatus: "UNKNOWN",
      reasons: ["Mock connector — not live synchronization"],
      recommendedAction: "Use manual import workflows for real data",
      calculatedAt: new Date(),
      version: CONNECTOR_REGISTRY_VERSION,
    };
  }

  if (def?.status === "BLOCKED" || !installation.enabled) {
    return {
      status: def?.status === "BLOCKED" ? "BLOCKED" : "DISABLED",
      score: 0,
      configurationValid: false,
      complianceValid: def?.status !== "BLOCKED",
      credentialValid: installation.credentialState !== "NOT_CONFIGURED",
      adapterAvailable: false,
      lastExecutionStatus: lastExec?.status ?? null,
      lastSuccessfulAt: installation.lastSuccessfulSyncAt,
      consecutiveFailures: failures,
      freshnessStatus: "NEVER",
      reasons: [def?.status === "BLOCKED" ? "Compliance blocked" : "Installation disabled"],
      calculatedAt: new Date(),
      version: CONNECTOR_REGISTRY_VERSION,
    };
  }

  const metrics = buildHealthMetrics({
    lastSyncAt: installation.lastSuccessfulSyncAt,
    importFailures: failures,
  });

  let status: ConnectorHealth["status"] = "HEALTHY";
  if (metrics.healthScore < 70) status = "DEGRADED";
  if (failures >= 3) status = "ATTENTION_REQUIRED";

  return {
    status,
    score: metrics.healthScore,
    configurationValid: true,
    complianceValid: def?.compliance.status !== "PROHIBITED",
    credentialValid:
      def?.credentialPolicy === "NOT_REQUIRED" ||
      installation.credentialState === "PLACEHOLDER_ONLY" ||
      installation.credentialState === "EXTERNALLY_MANAGED",
    adapterAvailable: def?.supportsManualSync ?? false,
    lastExecutionStatus: lastExec?.status ?? null,
    lastSuccessfulAt: installation.lastSuccessfulSyncAt,
    consecutiveFailures: failures,
    freshnessStatus: installation.lastSuccessfulSyncAt ? "FRESH" : "NEVER",
    reasons: failures > 0 ? [`${failures} recent failures`] : [],
    recommendedAction: failures > 0 ? "Review execution history" : null,
    calculatedAt: new Date(),
    version: CONNECTOR_REGISTRY_VERSION,
  };
}

export async function listConnectorExecutions(
  userId: string,
  installationId: string,
  opts?: { limit?: number; cursor?: string },
) {
  await assertConnectorOwned(userId, installationId);
  const limit = clampLimit(
    opts?.limit,
    PERF_LIMITS.connectorExecutions.default,
    PERF_LIMITS.connectorExecutions.max,
  );
  return prisma.connectorExecution.findMany({
    where: { userId, connectorInstallationId: installationId },
    orderBy: { startedAt: "desc" },
    take: limit + 1,
    ...(opts?.cursor ? { cursor: { id: opts.cursor }, skip: 1 } : {}),
  });
}

export { listConnectorDefinitions, CONNECTOR_REGISTRY_VERSION };
