-- CreateTable
CREATE TABLE "Connector" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "registryId" TEXT NOT NULL DEFAULT '',
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "provider" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "authMethod" TEXT NOT NULL DEFAULT 'NONE',
    "permissions" TEXT NOT NULL DEFAULT '[]',
    "supportedFeatures" TEXT NOT NULL DEFAULT '[]',
    "syncDirection" TEXT NOT NULL DEFAULT 'INBOUND',
    "syncFrequency" TEXT NOT NULL DEFAULT 'MANUAL',
    "status" TEXT NOT NULL DEFAULT 'INACTIVE',
    "lastSyncAt" DATETIME,
    "lastError" TEXT NOT NULL DEFAULT '',
    "healthScore" INTEGER NOT NULL DEFAULT 100,
    "config" TEXT NOT NULL DEFAULT '{}',
    "isReadOnly" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Connector_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConnectorCredential" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectorId" TEXT NOT NULL,
    "profileId" TEXT,
    "encryptedToken" TEXT NOT NULL DEFAULT '',
    "refreshToken" TEXT NOT NULL DEFAULT '',
    "tokenExpiresAt" DATETIME,
    "keyFingerprint" TEXT NOT NULL DEFAULT '',
    "lastRotatedAt" DATETIME,
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ConnectorCredential_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "Connector" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ConnectorCredential_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConnectorPermission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectorId" TEXT NOT NULL,
    "profileId" TEXT,
    "scope" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL DEFAULT true,
    "grantedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" DATETIME,
    "explanation" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "ConnectorPermission_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "Connector" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ConnectorPermission_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConnectorSync" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectorId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "syncType" TEXT NOT NULL DEFAULT 'incremental',
    "recordsFound" INTEGER NOT NULL DEFAULT 0,
    "recordsImported" INTEGER NOT NULL DEFAULT 0,
    "recordsSkipped" INTEGER NOT NULL DEFAULT 0,
    "recordsFailed" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT NOT NULL DEFAULT '',
    "startedAt" DATETIME,
    "completedAt" DATETIME,
    "latencyMs" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConnectorSync_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "Connector" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConnectorActivity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectorId" TEXT,
    "profileId" TEXT,
    "activityType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConnectorActivity_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "Connector" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConnectorHealth" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectorId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'healthy',
    "uptimePercent" REAL NOT NULL DEFAULT 100,
    "authFailures" INTEGER NOT NULL DEFAULT 0,
    "expiredTokens" INTEGER NOT NULL DEFAULT 0,
    "apiErrors" INTEGER NOT NULL DEFAULT 0,
    "importFailures" INTEGER NOT NULL DEFAULT 0,
    "syncLatencyMs" INTEGER NOT NULL DEFAULT 0,
    "dataFreshnessHours" REAL NOT NULL DEFAULT 0,
    "recordedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConnectorHealth_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "Connector" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ImportJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectorId" TEXT,
    "profileId" TEXT,
    "fileName" TEXT NOT NULL DEFAULT '',
    "fileType" TEXT NOT NULL DEFAULT '',
    "fileSize" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "totalRecords" INTEGER NOT NULL DEFAULT 0,
    "processedRecords" INTEGER NOT NULL DEFAULT 0,
    "failedRecords" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT NOT NULL DEFAULT '',
    "startedAt" DATETIME,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ImportJob_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "Connector" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ImportRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "jobId" TEXT NOT NULL,
    "syncId" TEXT,
    "externalId" TEXT NOT NULL DEFAULT '',
    "recordType" TEXT NOT NULL DEFAULT '',
    "title" TEXT NOT NULL DEFAULT '',
    "rawData" TEXT NOT NULL DEFAULT '{}',
    "mappedType" TEXT NOT NULL DEFAULT '',
    "mappedId" TEXT NOT NULL DEFAULT '',
    "isDuplicate" BOOLEAN NOT NULL DEFAULT false,
    "isImported" BOOLEAN NOT NULL DEFAULT false,
    "errorMessage" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ImportRecord_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ImportJob" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ImportRecord_syncId_fkey" FOREIGN KEY ("syncId") REFERENCES "ConnectorSync" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MappingRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectorId" TEXT NOT NULL,
    "sourceField" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetField" TEXT NOT NULL,
    "transform" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MappingRule_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "Connector" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SyncConflict" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "syncId" TEXT NOT NULL,
    "externalId" TEXT NOT NULL DEFAULT '',
    "recordType" TEXT NOT NULL DEFAULT '',
    "localData" TEXT NOT NULL DEFAULT '{}',
    "remoteData" TEXT NOT NULL DEFAULT '{}',
    "resolution" TEXT NOT NULL DEFAULT 'PENDING',
    "resolvedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SyncConflict_syncId_fkey" FOREIGN KEY ("syncId") REFERENCES "ConnectorSync" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Connector_profileId_status_idx" ON "Connector"("profileId", "status");

-- CreateIndex
CREATE INDEX "Connector_registryId_idx" ON "Connector"("registryId");

-- CreateIndex
CREATE INDEX "Connector_category_idx" ON "Connector"("category");

-- CreateIndex
CREATE INDEX "ConnectorCredential_connectorId_idx" ON "ConnectorCredential"("connectorId");

-- CreateIndex
CREATE INDEX "ConnectorCredential_profileId_idx" ON "ConnectorCredential"("profileId");

-- CreateIndex
CREATE INDEX "ConnectorPermission_profileId_granted_idx" ON "ConnectorPermission"("profileId", "granted");

-- CreateIndex
CREATE UNIQUE INDEX "ConnectorPermission_connectorId_scope_key" ON "ConnectorPermission"("connectorId", "scope");

-- CreateIndex
CREATE INDEX "ConnectorSync_connectorId_createdAt_idx" ON "ConnectorSync"("connectorId", "createdAt");

-- CreateIndex
CREATE INDEX "ConnectorSync_status_idx" ON "ConnectorSync"("status");

-- CreateIndex
CREATE INDEX "ConnectorActivity_connectorId_createdAt_idx" ON "ConnectorActivity"("connectorId", "createdAt");

-- CreateIndex
CREATE INDEX "ConnectorActivity_activityType_createdAt_idx" ON "ConnectorActivity"("activityType", "createdAt");

-- CreateIndex
CREATE INDEX "ConnectorHealth_connectorId_recordedAt_idx" ON "ConnectorHealth"("connectorId", "recordedAt");

-- CreateIndex
CREATE INDEX "ImportJob_connectorId_status_idx" ON "ImportJob"("connectorId", "status");

-- CreateIndex
CREATE INDEX "ImportJob_profileId_createdAt_idx" ON "ImportJob"("profileId", "createdAt");

-- CreateIndex
CREATE INDEX "ImportRecord_jobId_idx" ON "ImportRecord"("jobId");

-- CreateIndex
CREATE INDEX "ImportRecord_syncId_idx" ON "ImportRecord"("syncId");

-- CreateIndex
CREATE INDEX "ImportRecord_externalId_recordType_idx" ON "ImportRecord"("externalId", "recordType");

-- CreateIndex
CREATE INDEX "MappingRule_connectorId_isActive_idx" ON "MappingRule"("connectorId", "isActive");

-- CreateIndex
CREATE INDEX "SyncConflict_syncId_resolution_idx" ON "SyncConflict"("syncId", "resolution");
