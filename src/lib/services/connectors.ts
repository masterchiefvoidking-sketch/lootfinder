import { prisma } from "@/lib/prisma";
import { resolveUserId, forbidden } from "@/lib/auth/scoping";
import { assertProfileOwned } from "@/lib/auth/ownership";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import { createImportDraft } from "./import-queue";
import type {
  IntegrationCategory,
  ConnectorAuthMethod,
  ConnectorSyncFrequency,
  HubConnectorStatus,
  PermissionScope,
  ConnectorActivityType,
  ImportJobStatus,
} from "@/generated/prisma/client";
import {
  CONNECTOR_REGISTRY,
  getConnectorDefinition,
  DEFAULT_MAPPING_RULES,
  grantPermissions,
  revokePermission,
  activePermissions,
  detectDuplicates,
  detectConflicts,
  buildSyncResult,
  shouldRetry,
  applyMapping,
  buildHealthMetrics,
  isTokenExpired,
  hashCredentialFingerprint,
  processFileImport,
  requiresExplicitApproval,
  HUB_DISCLAIMER,
  CATEGORY_LABELS,
  type ConnectorDefinition,
  type SyncResult,
  type HealthMetrics,
  getCanonicalConnectorDefinition,
  assertConnectorExecutionAllowed,
  ConnectorComplianceError,
  listConnectorDefinitions,
} from "@/lib/connectors";
import {
  createConnectorInstallation,
  executeConnector,
} from "@/lib/connectors/service";

async function getProfileId(userId: string, profileId?: string | null): Promise<string | null> {
  if (profileId) {
    await assertProfileOwned(userId, profileId);
    return profileId;
  }
  const profile = await prisma.userProfile.findFirst({ where: { userId, isActive: true } });
  return profile?.id ?? null;
}

async function logActivity(
  activityType: ConnectorActivityType,
  title: string,
  description = "",
  connectorId?: string,
  profileId?: string | null,
  metadata: Record<string, unknown> = {},
) {
  return prisma.connectorActivity.create({
    data: {
      connectorId: connectorId ?? null,
      profileId: profileId ?? null,
      activityType,
      title,
      description,
      metadata: JSON.stringify(metadata),
    },
  });
}

export async function getIntegrationHubDashboard(userId: string, profileId?: string | null) {
  const pid = await getProfileId(userId, profileId);
  const [connectors, recentActivity, recentSyncs, importJobs] = await Promise.all([
    prisma.connector.findMany({
      where: { userId, ...(pid ? { profileId: pid } : {}) },
      include: {
        connectorPermissions: true,
        healthRecords: { orderBy: { recordedAt: "desc" }, take: 1 },
        syncs: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.connectorActivity.findMany({
      where: pid ? { profileId: pid } : { connector: { userId } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.connectorSync.findMany({
      where: { connector: { userId } },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { connector: { select: { name: true } } },
    }),
    prisma.importJob.findMany({
      where: { connector: { userId } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const registry = listConnectorDefinitions();
  const legacyRegistry = CONNECTOR_REGISTRY;
  const connectedIds = new Set(connectors.map((c) => c.registryId || c.connectorKey));
  const available = legacyRegistry.filter((r) => !connectedIds.has(r.registryId));

  const activeCount = connectors.filter((c) => c.status === "ACTIVE").length;
  const errorCount = connectors.filter((c) => c.status === "ERROR").length;
  const avgHealth =
    connectors.length > 0
      ? Math.round(connectors.reduce((s, c) => s + c.healthScore, 0) / connectors.length)
      : 100;

  return {
    connectors,
    registry,
    available,
    recentActivity,
    recentSyncs,
    importJobs,
    stats: {
      total: connectors.length,
      active: activeCount,
      errors: errorCount,
      available: available.length,
      avgHealth,
      registryTotal: legacyRegistry.length,
    },
    disclaimer: HUB_DISCLAIMER,
    categoryLabels: CATEGORY_LABELS,
  };
}

export async function connectIntegration(
  registryId: string,
  userId: string,
  options: {
    profileId?: string | null;
    grantedScopes?: PermissionScope[];
    config?: Record<string, unknown>;
    apiKey?: string;
  } = {},
) {
  const canonical = getCanonicalConnectorDefinition(registryId);
  if (canonical) {
    return createConnectorInstallation(userId, canonical.key, {
      profileId: options.profileId,
      configuration: options.config,
    });
  }

  const def = getConnectorDefinition(registryId);
  if (!def) throw new Error(`Unknown connector: ${registryId}`);

  const pid = await getProfileId(userId, options.profileId);
  const scopes = options.grantedScopes ?? def.defaultPermissions.filter(
    (s) => !["WRITE_CALENDAR", "WRITE_FILES", "EXPORT_DATA"].includes(s),
  );

  const connector = await prisma.connector.create({
    data: {
      userId,
      profileId: pid,
      registryId: def.registryId,
      name: def.name,
      version: def.version,
      provider: def.provider,
      category: def.category,
      authMethod: def.authMethod,
      permissions: JSON.stringify(scopes),
      supportedFeatures: JSON.stringify(def.supportedFeatures),
      syncDirection: def.syncDirection,
      syncFrequency: def.defaultFrequency,
      status: def.authMethod === "NONE" ? "ACTIVE" : "PENDING_AUTH",
      isReadOnly: def.isReadOnly,
      config: JSON.stringify(options.config ?? {}),
      healthScore: 100,
    },
  });

  for (const scope of scopes) {
    await prisma.connectorPermission.create({
      data: {
        connectorId: connector.id,
        profileId: pid,
        scope,
        granted: true,
        explanation: `Granted on connection: ${scope}`,
      },
    });
  }

  for (const rule of DEFAULT_MAPPING_RULES) {
    await prisma.mappingRule.create({
      data: {
        connectorId: connector.id,
        sourceField: rule.sourceField,
        targetType: rule.targetType,
        targetField: rule.targetField,
        transform: rule.transform ?? "",
      },
    });
  }

  if (options.apiKey) {
    const fingerprint = hashCredentialFingerprint(options.apiKey);
    await prisma.connectorCredential.create({
      data: {
        connectorId: connector.id,
        profileId: pid,
        credentialFingerprint: fingerprint,
        keyFingerprint: fingerprint,
        lastRotatedAt: new Date(),
      },
    });
    await prisma.connector.update({
      where: { id: connector.id },
      data: { status: "ACTIVE" },
    });
  }

  await logActivity(
    "CONNECTION_CREATED",
    `Connected ${def.name}`,
    `Permissions: ${scopes.join(", ")}`,
    connector.id,
    pid,
    { registryId, scopes },
  );

  for (const scope of scopes) {
    await logActivity(
      "PERMISSION_GRANTED",
      `Granted ${scope}`,
      `Read-only default: ${def.isReadOnly}`,
      connector.id,
      pid,
    );
  }

  await auditSensitiveMutation(userId, "connector", "connector.connect", "Connector", connector.id, {
    registryId,
  });

  return connector;
}

export async function revokeIntegration(connectorId: string, userId: string, profileId?: string | null) {
  const pid = await getProfileId(userId, profileId);
  const connector = await prisma.connector.findFirst({ where: { id: connectorId, userId } });
  if (!connector) forbidden();

  await prisma.connectorPermission.updateMany({
    where: { connectorId },
    data: { granted: false, revokedAt: new Date() },
  });

  await prisma.connectorCredential.updateMany({
    where: { connectorId },
    data: { isRevoked: true },
  });

  const updated = await prisma.connector.update({
    where: { id: connectorId },
    data: { status: "REVOKED", healthScore: 0 },
  });

  await logActivity(
    "PERMISSION_REVOKED",
    `Revoked ${updated.name}`,
    "All permissions revoked. Credentials invalidated.",
    connectorId,
    pid,
  );

  await auditSensitiveMutation(userId, "credential", "connector.revoke", "Connector", connectorId);

  return updated;
}

export async function reconnectIntegration(connectorId: string, userId: string, apiKey?: string) {
  const connector = await prisma.connector.findFirst({ where: { id: connectorId, userId } });
  if (!connector) forbidden();

  if (apiKey) {
    const fingerprint = hashCredentialFingerprint(apiKey);
    await prisma.connectorCredential.create({
      data: {
        connectorId,
        profileId: connector.profileId,
        credentialFingerprint: fingerprint,
        keyFingerprint: fingerprint,
        lastRotatedAt: new Date(),
      },
    });
  }

  const updated = await prisma.connector.update({
    where: { id: connectorId },
    data: { status: "ACTIVE", lastError: "", healthScore: 100 },
  });

  await logActivity("RECONNECTED", `Reconnected ${connector.name}`, "", connectorId, connector.profileId);
  return updated;
}

export async function updateConnectorPermissions(
  connectorId: string,
  scopes: PermissionScope[],
  userId: string,
  profileId?: string | null,
) {
  const pid = await getProfileId(userId, profileId);
  const connector = await prisma.connector.findFirst({
    where: { id: connectorId, userId },
    include: { connectorPermissions: true },
  });
  if (!connector) forbidden();

  const def = getConnectorDefinition(connector.registryId);
  const isReadOnly = connector.isReadOnly;

  for (const scope of scopes) {
    const isWrite = ["WRITE_CALENDAR", "WRITE_FILES", "EXPORT_DATA"].includes(scope);
    if (isReadOnly && isWrite) {
      throw new Error(`Write permission ${scope} requires disabling read-only mode first`);
    }

    await prisma.connectorPermission.upsert({
      where: { connectorId_scope: { connectorId, scope } },
      create: {
        connectorId,
        profileId: pid,
        scope,
        granted: true,
        explanation: "User granted permission",
      },
      update: { granted: true, revokedAt: null },
    });

    await logActivity("PERMISSION_GRANTED", `Granted ${scope}`, "", connectorId, pid);
  }

  await prisma.connector.update({
    where: { id: connectorId },
    data: { permissions: JSON.stringify(scopes) },
  });

  return prisma.connector.findUniqueOrThrow({
    where: { id: connectorId },
    include: { connectorPermissions: true },
  });
}

export async function runConnectorSync(
  connectorId: string,
  userId: string,
  syncType: "manual" | "scheduled" | "incremental" = "manual",
): Promise<{ sync: Awaited<ReturnType<typeof prisma.connectorSync.create>>; result: SyncResult }> {
  const installation = await prisma.connector.findFirst({ where: { id: connectorId, userId } });
  if (!installation) forbidden();

  const canonical = getCanonicalConnectorDefinition(installation.connectorKey || installation.registryId);
  if (canonical) {
    try {
      assertConnectorExecutionAllowed({
        connectorDefinition: canonical,
        executionType: syncType === "scheduled" ? "SCHEDULED_SYNC" : "MANUAL_SYNC",
        collectionMethod: canonical.collectionMethods[0] ?? "USER_UPLOAD",
        actor: { userId },
      });
    } catch (err) {
      if (err instanceof ConnectorComplianceError) {
        throw new Error(err.message);
      }
      throw err;
    }

    if (canonical.status === "MOCK" || canonical.status === "DISABLED") {
      await executeConnector(userId, connectorId, { executionType: "MANUAL_SYNC" });
      const sync = await prisma.connectorSync.create({
        data: {
          connectorId,
          status: canonical.status === "MOCK" ? "COMPLETED" : "FAILED",
          syncType,
          recordsFound: 0,
          recordsImported: 0,
          errorMessage: canonical.status === "MOCK" ? "Mock — no live data" : "Connector disabled",
          completedAt: new Date(),
        },
      });
      return {
        sync,
        result: buildSyncResult(0, 0, 0, 0, 0, 0, Date.now()),
      };
    }
  }

  const startMs = Date.now();
  const connector = await prisma.connector.findFirst({
    where: { id: connectorId, userId },
    include: { credentials: { where: { isRevoked: false } }, mappingRules: { where: { isActive: true } } },
  });
  if (!connector) forbidden();

  if (connector.status === "REVOKED") {
    throw new Error("Connector has been revoked");
  }

  const sync = await prisma.connectorSync.create({
    data: {
      connectorId,
      status: "RUNNING",
      syncType,
      startedAt: new Date(),
    },
  });

  await logActivity("SYNC_STARTED", `Sync started for ${connector.name}`, syncType, connectorId, connector.profileId);

  try {
    const credential = connector.credentials[0];
    if (credential?.tokenExpiresAt && isTokenExpired(credential.tokenExpiresAt)) {
      throw new Error("Authentication token expired — please reconnect");
    }

    const mockRecords = generateMockSyncRecords(connector.registryId);
    const existing = await prisma.importRecord.findMany({
      where: { sync: { connectorId } },
      select: { externalId: true, recordType: true, title: true },
      take: 1000,
    });

    const { unique, duplicates } = detectDuplicates(mockRecords, existing);
    const conflicts = detectConflicts([], mockRecords);

    let imported = 0;
    let failed = 0;

    for (const record of unique) {
      try {
        const mapped = applyMapping(
          record.rawData,
          connector.mappingRules.map((r) => ({
            sourceField: r.sourceField,
            targetType: r.targetType,
            targetField: r.targetField,
            transform: r.transform || undefined,
            isActive: r.isActive,
          })),
        );
        const { draft } = await createImportDraft(
          {
            title: record.title,
            category: "FREEBIES",
            summary: `Imported via ${connector.name}`,
            estimatedValue: Number(mapped.estimatedValue ?? 0),
            effortLevel: "LOW",
            importMethod: "JSON_IMPORT",
            rawPayload: { ...record.rawData, connectorId, syncId: sync.id },
          },
          userId,
        );

        await prisma.importRecord.create({
          data: {
            jobId: await ensureImportJob(connectorId, connector.profileId),
            syncId: sync.id,
            externalId: record.externalId,
            recordType: record.recordType,
            title: record.title,
            rawData: JSON.stringify(record.rawData),
            mappedType: record.recordType,
            mappedId: draft.id,
            isImported: true,
          },
        });
        imported++;
      } catch {
        failed++;
      }
    }

    for (const conflict of conflicts) {
      await prisma.syncConflict.create({
        data: {
          syncId: sync.id,
          externalId: conflict.externalId,
          recordType: conflict.recordType,
          localData: JSON.stringify(conflict.localData),
          remoteData: JSON.stringify(conflict.remoteData),
        },
      });
    }

    const result = buildSyncResult(
      mockRecords.length,
      imported,
      duplicates.length,
      failed,
      duplicates.length,
      conflicts.length,
      startMs,
    );

    await prisma.connectorSync.update({
      where: { id: sync.id },
      data: {
        status: failed > 0 && imported === 0 ? "FAILED" : failed > 0 ? "PARTIAL" : "COMPLETED",
        recordsFound: result.recordsFound,
        recordsImported: result.recordsImported,
        recordsSkipped: result.recordsSkipped,
        recordsFailed: result.recordsFailed,
        completedAt: new Date(),
        latencyMs: result.latencyMs,
      },
    });

    const health = buildHealthMetrics({
      syncLatencyMs: result.latencyMs,
      lastSyncAt: new Date(),
      importFailures: failed,
    });

    await prisma.connectorHealth.create({
      data: {
        connectorId,
        status: health.status,
        uptimePercent: health.uptimePercent,
        authFailures: health.authFailures,
        expiredTokens: health.expiredTokens,
        apiErrors: health.apiErrors,
        importFailures: health.importFailures,
        syncLatencyMs: health.syncLatencyMs,
        dataFreshnessHours: health.dataFreshnessHours,
      },
    });

    await prisma.connector.update({
      where: { id: connectorId },
      data: {
        lastSyncAt: new Date(),
        lastError: "",
        healthScore: health.healthScore,
        status: "ACTIVE",
      },
    });

    await logActivity(
      "SYNC_COMPLETED",
      `Sync completed for ${connector.name}`,
      `Imported ${imported}, skipped ${duplicates.length}, failed ${failed}`,
      connectorId,
      connector.profileId,
      result as unknown as Record<string, unknown>,
    );

    return { sync: await prisma.connectorSync.findUniqueOrThrow({ where: { id: sync.id } }), result };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sync failed";
    await prisma.connectorSync.update({
      where: { id: sync.id },
      data: { status: "FAILED", errorMessage: message, completedAt: new Date() },
    });
    await prisma.connector.update({
      where: { id: connectorId },
      data: { status: "ERROR", lastError: message },
    });
    await logActivity("SYNC_FAILED", `Sync failed for ${connector.name}`, message, connectorId, connector.profileId);
    throw err;
  }
}

async function ensureImportJob(connectorId: string, profileId: string | null): Promise<string> {
  const job = await prisma.importJob.create({
    data: {
      connectorId,
      profileId,
      fileName: `sync-${Date.now()}`,
      fileType: "sync",
      status: "PROCESSING",
      startedAt: new Date(),
    },
  });
  return job.id;
}

function generateMockSyncRecords(registryId: string) {
  const def = getConnectorDefinition(registryId);
  if (!def) return [];

  return [
    {
      externalId: `${registryId}-1`,
      recordType: def.category === "EMAIL" ? "email" : "opportunity",
      title: `Sample import from ${def.name}`,
      rawData: {
        title: `Sample import from ${def.name}`,
        source: def.provider,
        importedAt: new Date().toISOString(),
        estimatedValue: 500,
      },
    },
  ];
}

export async function processFileImportJob(
  fileName: string,
  content: string,
  userId: string,
  connectorId?: string,
  profileId?: string | null,
) {
  const pid = await getProfileId(userId, profileId);
  const fileType = fileName.split(".").pop()?.toLowerCase() ?? "";

  const job = await prisma.importJob.create({
    data: {
      connectorId: connectorId ?? null,
      profileId: pid,
      fileName,
      fileType,
      fileSize: content.length,
      status: "PROCESSING",
      startedAt: new Date(),
    },
  });

  await logActivity("SYNC_STARTED", `File import started: ${fileName}`, "", connectorId, pid);

  try {
    const rows = processFileImport({ fileName, fileType, content });
    const existing = await prisma.importRecord.findMany({
      select: { externalId: true, recordType: true, title: true },
      take: 5000,
    });

    const { unique, duplicates } = detectDuplicates(rows, existing);
    let processed = 0;
    let failed = 0;

    for (const row of unique) {
      try {
        await prisma.importRecord.create({
          data: {
            jobId: job.id,
            externalId: row.externalId,
            recordType: row.recordType,
            title: row.title,
            rawData: JSON.stringify(row.rawData),
            isImported: true,
          },
        });

        if (row.recordType === "opportunity") {
          await createImportDraft(
            {
              title: row.title,
              category: "FREEBIES",
              summary: `Imported from ${fileName}`,
              estimatedValue: Number(row.rawData.value ?? row.rawData.estimatedvalue ?? 0),
              effortLevel: "LOW",
              importMethod: "CSV_IMPORT",
              rawPayload: row.rawData,
            },
            userId,
          );
        }
        processed++;
      } catch {
        failed++;
      }
    }

    await prisma.importJob.update({
      where: { id: job.id },
      data: {
        status: failed > 0 && processed === 0 ? "FAILED" : failed > 0 ? "PARTIAL" : "COMPLETED",
        totalRecords: rows.length,
        processedRecords: processed,
        failedRecords: failed,
        completedAt: new Date(),
      },
    });

    await logActivity(
      "IMPORT_COMPLETED",
      `File import completed: ${fileName}`,
      `Processed ${processed}, duplicates ${duplicates.length}, failed ${failed}`,
      connectorId,
      pid,
    );

    return { job: await prisma.importJob.findUniqueOrThrow({ where: { id: job.id } }), processed, duplicates: duplicates.length, failed };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Import failed";
    await prisma.importJob.update({
      where: { id: job.id },
      data: { status: "FAILED", errorMessage: message, completedAt: new Date() },
    });
    await logActivity("IMPORT_FAILED", `File import failed: ${fileName}`, message, connectorId, pid);
    throw err;
  }
}

export async function deleteImportedData(connectorId: string, userId: string, profileId?: string | null) {
  const pid = await getProfileId(userId, profileId);
  const connector = await prisma.connector.findFirst({ where: { id: connectorId, userId } });
  if (!connector) forbidden();

  const deleted = await prisma.importRecord.deleteMany({
    where: { sync: { connectorId } },
  });

  await logActivity(
    "DATA_DELETED",
    "Imported data deleted",
    `Removed ${deleted.count} records`,
    connectorId,
    pid,
  );

  return { deletedCount: deleted.count };
}

export async function getConnectorDetail(connectorId: string, userId: string) {
  const connector = await prisma.connector.findFirst({
    where: { id: connectorId, userId },
    include: {
      connectorPermissions: true,
      credentials: { where: { isRevoked: false } },
      syncs: { orderBy: { createdAt: "desc" }, take: 20 },
      activities: { orderBy: { createdAt: "desc" }, take: 30 },
      healthRecords: { orderBy: { recordedAt: "desc" }, take: 10 },
      mappingRules: { where: { isActive: true } },
      importJobs: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!connector) forbidden();
  return connector;
}

export async function getActivityLog(userId: string, limit = 50, connectorId?: string) {
  return prisma.connectorActivity.findMany({
    where: connectorId ? { connectorId, connector: { userId } } : { connector: { userId } },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { connector: { select: { name: true } } },
  });
}

export async function getConnectorHealth(connectorId: string, userId: string): Promise<HealthMetrics> {
  const connector = await prisma.connector.findFirst({
    where: { id: connectorId, userId },
    include: {
      credentials: { where: { isRevoked: false } },
      healthRecords: { orderBy: { recordedAt: "desc" }, take: 1 },
      syncs: { where: { status: "FAILED" }, take: 10 },
    },
  });
  if (!connector) forbidden();

  const expiredTokens = connector.credentials.filter(
    (c) => c.tokenExpiresAt && isTokenExpired(c.tokenExpiresAt),
  ).length;

  const lastHealth = connector.healthRecords[0];

  return buildHealthMetrics({
    authFailures: lastHealth?.authFailures ?? 0,
    expiredTokens,
    apiErrors: lastHealth?.apiErrors ?? 0,
    importFailures: connector.syncs.length,
    syncLatencyMs: lastHealth?.syncLatencyMs ?? 0,
    lastSyncAt: connector.lastSyncAt,
  });
}

export async function disableConnector(connectorId: string, userId: string) {
  const existing = await prisma.connector.findFirst({ where: { id: connectorId, userId } });
  if (!existing) forbidden();
  const connector = await prisma.connector.update({
    where: { id: connectorId },
    data: { status: "DISABLED" },
  });
  await logActivity("CONNECTOR_DISABLED", `Disabled ${connector.name}`, "", connectorId, connector.profileId);
  return connector;
}

export async function enableConnector(connectorId: string, userId: string) {
  const existing = await prisma.connector.findFirst({ where: { id: connectorId, userId } });
  if (!existing) forbidden();
  const connector = await prisma.connector.update({
    where: { id: connectorId },
    data: { status: "ACTIVE" },
  });
  await logActivity("CONNECTOR_ENABLED", `Enabled ${connector.name}`, "", connectorId, connector.profileId);
  return connector;
}

export async function seedConnectorHub(userId: string) {
  const count = await prisma.connector.count({ where: { userId } });
  if (count > 0) return;

  await connectIntegration("file-import-csv", userId);
  await connectIntegration("local-folder", userId);
  await connectIntegration("marketplace-saved-search", userId);

  const csvConnector = await prisma.connector.findFirst({
    where: { userId, registryId: "file-import-csv" },
  });
  if (csvConnector) {
    await runConnectorSync(csvConnector.id, userId, "manual").catch(() => null);
  }
}

export { CONNECTOR_REGISTRY, getConnectorDefinition, HUB_DISCLAIMER, CATEGORY_LABELS };
export type { ConnectorDefinition };
