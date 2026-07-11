/*
  Warnings:

  - You are about to drop the column `encryptedToken` on the `ConnectorCredential` table. All the data in the column will be lost.
  - You are about to drop the column `isEncryptedReady` on the `VaultDocument` table. All the data in the column will be lost.
  - Added the required column `userId` to the `AutomationRule` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `AutomationSettings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `Connector` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `ImportDraft` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `IntelligenceSettings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `LearnedPreferences` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `Notification` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `Opportunity` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `Project` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `SavedLoot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `SavedOpportunityFilter` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `UserProfile` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "emailVerified" DATETIME,
    "passwordHash" TEXT,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "image" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- Seed development user (password set by prisma/seed.ts)
INSERT INTO "User" ("id", "email", "name", "role", "passwordHash", "updatedAt")
VALUES ('seed-dev-user-001', 'dev@lootfinder.local', 'LootFinder Dev', 'ADMIN', '', CURRENT_TIMESTAMP);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" DATETIME NOT NULL,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SecurityAuditEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL DEFAULT '',
    "targetId" TEXT NOT NULL DEFAULT '',
    "outcome" TEXT NOT NULL DEFAULT 'success',
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SecurityAuditEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AutomationRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "trigger" TEXT NOT NULL,
    "triggerValue" TEXT NOT NULL DEFAULT '',
    "action" TEXT NOT NULL,
    "actionValue" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AutomationRule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AutomationRule" ("action", "actionValue", "createdAt", "description", "id", "isActive", "name", "priority", "trigger", "triggerValue", "updatedAt", "userId") SELECT "action", "actionValue", "createdAt", "description", "id", "isActive", "name", "priority", "trigger", "triggerValue", "updatedAt", 'seed-dev-user-001' FROM "AutomationRule";
DROP TABLE "AutomationRule";
ALTER TABLE "new_AutomationRule" RENAME TO "AutomationRule";
CREATE INDEX "AutomationRule_userId_isActive_priority_idx" ON "AutomationRule"("userId", "isActive", "priority");
CREATE INDEX "AutomationRule_userId_idx" ON "AutomationRule"("userId");
CREATE TABLE "new_AutomationSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "automationEnabled" BOOLEAN NOT NULL DEFAULT true,
    "deadlineReminderDays" TEXT NOT NULL DEFAULT '[7,3,1,0]',
    "notificationCooldownMin" INTEGER NOT NULL DEFAULT 60,
    "suppressDuplicates" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AutomationSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AutomationSettings" ("automationEnabled", "deadlineReminderDays", "id", "notificationCooldownMin", "suppressDuplicates", "updatedAt", "userId") SELECT "automationEnabled", "deadlineReminderDays", "id", "notificationCooldownMin", "suppressDuplicates", "updatedAt", 'seed-dev-user-001' FROM "AutomationSettings";
DROP TABLE "AutomationSettings";
ALTER TABLE "new_AutomationSettings" RENAME TO "AutomationSettings";
CREATE UNIQUE INDEX "AutomationSettings_userId_key" ON "AutomationSettings"("userId");
CREATE TABLE "new_Connector" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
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
    CONSTRAINT "Connector_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Connector_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Connector" ("authMethod", "category", "config", "createdAt", "healthScore", "id", "isReadOnly", "lastError", "lastSyncAt", "name", "permissions", "profileId", "provider", "registryId", "status", "supportedFeatures", "syncDirection", "syncFrequency", "updatedAt", "version", "userId") SELECT "authMethod", "category", "config", "createdAt", "healthScore", "id", "isReadOnly", "lastError", "lastSyncAt", "name", "permissions", "profileId", "provider", "registryId", "status", "supportedFeatures", "syncDirection", "syncFrequency", "updatedAt", "version", 'seed-dev-user-001' FROM "Connector";
DROP TABLE "Connector";
ALTER TABLE "new_Connector" RENAME TO "Connector";
CREATE INDEX "Connector_profileId_status_idx" ON "Connector"("profileId", "status");
CREATE INDEX "Connector_userId_status_idx" ON "Connector"("userId", "status");
CREATE INDEX "Connector_userId_idx" ON "Connector"("userId");
CREATE INDEX "Connector_registryId_idx" ON "Connector"("registryId");
CREATE INDEX "Connector_category_idx" ON "Connector"("category");
CREATE TABLE "new_ConnectorCredential" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "connectorId" TEXT NOT NULL,
    "profileId" TEXT,
    "credentialFingerprint" TEXT NOT NULL DEFAULT '',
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
INSERT INTO "new_ConnectorCredential" ("connectorId", "createdAt", "id", "isRevoked", "keyFingerprint", "lastRotatedAt", "profileId", "refreshToken", "tokenExpiresAt", "updatedAt") SELECT "connectorId", "createdAt", "id", "isRevoked", "keyFingerprint", "lastRotatedAt", "profileId", "refreshToken", "tokenExpiresAt", "updatedAt" FROM "ConnectorCredential";
DROP TABLE "ConnectorCredential";
ALTER TABLE "new_ConnectorCredential" RENAME TO "ConnectorCredential";
CREATE INDEX "ConnectorCredential_connectorId_idx" ON "ConnectorCredential"("connectorId");
CREATE INDEX "ConnectorCredential_profileId_idx" ON "ConnectorCredential"("profileId");
CREATE TABLE "new_ImportDraft" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'FREEBIES',
    "summary" TEXT NOT NULL DEFAULT '',
    "estimatedValue" REAL NOT NULL DEFAULT 0,
    "effortLevel" TEXT NOT NULL DEFAULT 'MEDIUM',
    "deadline" DATETIME,
    "locationLimits" TEXT NOT NULL DEFAULT '',
    "eligibility" TEXT NOT NULL DEFAULT '',
    "sourceUrl" TEXT,
    "recommendedAction" TEXT NOT NULL DEFAULT '',
    "normalizedTitle" TEXT NOT NULL,
    "normalizedUrl" TEXT NOT NULL DEFAULT '',
    "importMethod" TEXT NOT NULL,
    "importStatus" TEXT NOT NULL DEFAULT 'IMPORTED',
    "rawPayload" TEXT NOT NULL DEFAULT '{}',
    "duplicateNote" TEXT NOT NULL DEFAULT '',
    "duplicateOfDraftId" TEXT,
    "duplicateOfOpportunityId" TEXT,
    "approvedOpportunityId" TEXT,
    "sourceId" TEXT,
    "importBatchId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ImportDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ImportDraft_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ImportDraft_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ImportDraft" ("approvedOpportunityId", "category", "createdAt", "deadline", "duplicateNote", "duplicateOfDraftId", "duplicateOfOpportunityId", "effortLevel", "eligibility", "estimatedValue", "id", "importBatchId", "importMethod", "importStatus", "locationLimits", "normalizedTitle", "normalizedUrl", "rawPayload", "recommendedAction", "sourceId", "sourceUrl", "summary", "title", "updatedAt", "userId") SELECT "approvedOpportunityId", "category", "createdAt", "deadline", "duplicateNote", "duplicateOfDraftId", "duplicateOfOpportunityId", "effortLevel", "eligibility", "estimatedValue", "id", "importBatchId", "importMethod", "importStatus", "locationLimits", "normalizedTitle", "normalizedUrl", "rawPayload", "recommendedAction", "sourceId", "sourceUrl", "summary", "title", "updatedAt", 'seed-dev-user-001' FROM "ImportDraft";
DROP TABLE "ImportDraft";
ALTER TABLE "new_ImportDraft" RENAME TO "ImportDraft";
CREATE UNIQUE INDEX "ImportDraft_approvedOpportunityId_key" ON "ImportDraft"("approvedOpportunityId");
CREATE INDEX "ImportDraft_userId_idx" ON "ImportDraft"("userId");
CREATE INDEX "ImportDraft_userId_importStatus_idx" ON "ImportDraft"("userId", "importStatus");
CREATE TABLE "new_IntelligenceSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "learningEnabled" BOOLEAN NOT NULL DEFAULT true,
    "learningPaused" BOOLEAN NOT NULL DEFAULT false,
    "disabledSignals" TEXT NOT NULL DEFAULT '[]',
    "excludedCategories" TEXT NOT NULL DEFAULT '[]',
    "excludedSourceIds" TEXT NOT NULL DEFAULT '[]',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IntelligenceSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_IntelligenceSettings" ("disabledSignals", "excludedCategories", "excludedSourceIds", "id", "learningEnabled", "learningPaused", "updatedAt", "userId") SELECT "disabledSignals", "excludedCategories", "excludedSourceIds", "id", "learningEnabled", "learningPaused", "updatedAt", 'seed-dev-user-001' FROM "IntelligenceSettings";
DROP TABLE "IntelligenceSettings";
ALTER TABLE "new_IntelligenceSettings" RENAME TO "IntelligenceSettings";
CREATE UNIQUE INDEX "IntelligenceSettings_userId_key" ON "IntelligenceSettings"("userId");
CREATE TABLE "new_LearnedPreferences" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "favoriteCategories" TEXT NOT NULL DEFAULT '{}',
    "favoriteSources" TEXT NOT NULL DEFAULT '{}',
    "preferredValueMin" REAL NOT NULL DEFAULT 0,
    "preferredValueMax" REAL NOT NULL DEFAULT 0,
    "preferredPaperworkLevel" TEXT,
    "preferredContractLevel" TEXT,
    "preferredGeographicArea" TEXT NOT NULL DEFAULT '',
    "preferredIndustries" TEXT NOT NULL DEFAULT '[]',
    "preferredFundingTypes" TEXT NOT NULL DEFAULT '[]',
    "preferredDealTypes" TEXT NOT NULL DEFAULT '[]',
    "preferredReminderFrequency" TEXT NOT NULL DEFAULT 'WEEKLY',
    "preferredReviewTimes" TEXT NOT NULL DEFAULT '[]',
    "preferredEffortLevel" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LearnedPreferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_LearnedPreferences" ("favoriteCategories", "favoriteSources", "id", "preferredContractLevel", "preferredDealTypes", "preferredEffortLevel", "preferredFundingTypes", "preferredGeographicArea", "preferredIndustries", "preferredPaperworkLevel", "preferredReminderFrequency", "preferredReviewTimes", "preferredValueMax", "preferredValueMin", "updatedAt", "userId") SELECT "favoriteCategories", "favoriteSources", "id", "preferredContractLevel", "preferredDealTypes", "preferredEffortLevel", "preferredFundingTypes", "preferredGeographicArea", "preferredIndustries", "preferredPaperworkLevel", "preferredReminderFrequency", "preferredReviewTimes", "preferredValueMax", "preferredValueMin", "updatedAt", 'seed-dev-user-001' FROM "LearnedPreferences";
DROP TABLE "LearnedPreferences";
ALTER TABLE "new_LearnedPreferences" RENAME TO "LearnedPreferences";
CREATE UNIQUE INDEX "LearnedPreferences_userId_key" ON "LearnedPreferences"("userId");
CREATE TABLE "new_Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "opportunityId" TEXT,
    "sourceId" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isSuppressed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Notification_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Notification" ("createdAt", "id", "isRead", "isSuppressed", "message", "opportunityId", "sourceId", "title", "type", "userId") SELECT "createdAt", "id", "isRead", "isSuppressed", "message", "opportunityId", "sourceId", "title", "type", 'seed-dev-user-001' FROM "Notification";
DROP TABLE "Notification";
ALTER TABLE "new_Notification" RENAME TO "Notification";
CREATE INDEX "Notification_userId_isRead_createdAt_idx" ON "Notification"("userId", "isRead", "createdAt");
CREATE INDEX "Notification_isRead_createdAt_idx" ON "Notification"("isRead", "createdAt");
CREATE INDEX "Notification_type_idx" ON "Notification"("type");
CREATE TABLE "new_Opportunity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "estimatedValue" REAL NOT NULL,
    "effortLevel" TEXT NOT NULL,
    "riskLevel" TEXT NOT NULL DEFAULT 'LOW',
    "deadline" DATETIME,
    "locationLimits" TEXT NOT NULL DEFAULT '',
    "eligibility" TEXT NOT NULL DEFAULT '',
    "sourceUrl" TEXT,
    "recommendedAction" TEXT NOT NULL DEFAULT '',
    "competitionLevel" INTEGER NOT NULL DEFAULT 5,
    "paperworkBurden" INTEGER NOT NULL DEFAULT 5,
    "contractBurden" INTEGER NOT NULL DEFAULT 3,
    "upfrontCost" REAL NOT NULL DEFAULT 0,
    "scamRisk" INTEGER NOT NULL DEFAULT 2,
    "repeatability" INTEGER NOT NULL DEFAULT 5,
    "isOfficialSource" BOOLEAN NOT NULL DEFAULT true,
    "hasVerifiedOrg" BOOLEAN NOT NULL DEFAULT true,
    "requiresUpfrontFee" BOOLEAN NOT NULL DEFAULT false,
    "hasVagueTerms" BOOLEAN NOT NULL DEFAULT false,
    "requiresSensitiveInfo" BOOLEAN NOT NULL DEFAULT false,
    "hasHiddenSubscription" BOOLEAN NOT NULL DEFAULT false,
    "hasLongContract" BOOLEAN NOT NULL DEFAULT false,
    "requiresPersonalGuarantee" BOOLEAN NOT NULL DEFAULT false,
    "predatoryApr" BOOLEAN NOT NULL DEFAULT false,
    "fakeGrantLanguage" BOOLEAN NOT NULL DEFAULT false,
    "sourceId" TEXT,
    "estimatedTimeMinutes" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Opportunity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Opportunity_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Opportunity" ("category", "competitionLevel", "contractBurden", "createdAt", "deadline", "effortLevel", "eligibility", "estimatedTimeMinutes", "estimatedValue", "fakeGrantLanguage", "hasHiddenSubscription", "hasLongContract", "hasVagueTerms", "hasVerifiedOrg", "id", "isOfficialSource", "locationLimits", "paperworkBurden", "predatoryApr", "recommendedAction", "repeatability", "requiresPersonalGuarantee", "requiresSensitiveInfo", "requiresUpfrontFee", "riskLevel", "scamRisk", "sourceId", "sourceUrl", "summary", "title", "updatedAt", "upfrontCost", "userId") SELECT "category", "competitionLevel", "contractBurden", "createdAt", "deadline", "effortLevel", "eligibility", "estimatedTimeMinutes", "estimatedValue", "fakeGrantLanguage", "hasHiddenSubscription", "hasLongContract", "hasVagueTerms", "hasVerifiedOrg", "id", "isOfficialSource", "locationLimits", "paperworkBurden", "predatoryApr", "recommendedAction", "repeatability", "requiresPersonalGuarantee", "requiresSensitiveInfo", "requiresUpfrontFee", "riskLevel", "scamRisk", "sourceId", "sourceUrl", "summary", "title", "updatedAt", "upfrontCost", 'seed-dev-user-001' FROM "Opportunity";
DROP TABLE "Opportunity";
ALTER TABLE "new_Opportunity" RENAME TO "Opportunity";
CREATE INDEX "Opportunity_userId_idx" ON "Opportunity"("userId");
CREATE INDEX "Opportunity_userId_createdAt_idx" ON "Opportunity"("userId", "createdAt");
CREATE INDEX "Opportunity_userId_category_idx" ON "Opportunity"("userId", "category");
CREATE TABLE "new_Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "profileId" TEXT,
    "name" TEXT NOT NULL,
    "projectType" TEXT NOT NULL DEFAULT 'CUSTOM',
    "description" TEXT NOT NULL DEFAULT '',
    "estimatedBudget" REAL NOT NULL DEFAULT 0,
    "confirmedBudget" REAL NOT NULL DEFAULT 0,
    "location" TEXT NOT NULL DEFAULT '',
    "isBusiness" BOOLEAN NOT NULL DEFAULT false,
    "industry" TEXT NOT NULL DEFAULT '',
    "timeline" TEXT NOT NULL DEFAULT '',
    "currentFunding" REAL NOT NULL DEFAULT 0,
    "targetCompletionDate" DATETIME,
    "actualCompletionDate" DATETIME,
    "estimatedROI" REAL NOT NULL DEFAULT 0,
    "projectNotes" TEXT NOT NULL DEFAULT '',
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "status" TEXT NOT NULL DEFAULT 'PLANNING',
    "confidenceScore" REAL NOT NULL DEFAULT 50,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Project_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Project_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Project" ("actualCompletionDate", "confidenceScore", "confirmedBudget", "createdAt", "currentFunding", "description", "estimatedBudget", "estimatedROI", "id", "industry", "isBusiness", "location", "name", "priority", "profileId", "projectNotes", "projectType", "status", "targetCompletionDate", "timeline", "updatedAt", "userId") SELECT "actualCompletionDate", "confidenceScore", "confirmedBudget", "createdAt", "currentFunding", "description", "estimatedBudget", "estimatedROI", "id", "industry", "isBusiness", "location", "name", "priority", "profileId", "projectNotes", "projectType", "status", "targetCompletionDate", "timeline", "updatedAt", 'seed-dev-user-001' FROM "Project";
DROP TABLE "Project";
ALTER TABLE "new_Project" RENAME TO "Project";
CREATE INDEX "Project_profileId_status_idx" ON "Project"("profileId", "status");
CREATE INDEX "Project_userId_status_idx" ON "Project"("userId", "status");
CREATE INDEX "Project_userId_idx" ON "Project"("userId");
CREATE INDEX "Project_projectType_idx" ON "Project"("projectType");
CREATE TABLE "new_SavedLoot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SavedLoot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SavedLoot_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SavedLoot" ("createdAt", "id", "notes", "opportunityId", "status", "updatedAt", "userId") SELECT "createdAt", "id", "notes", "opportunityId", "status", "updatedAt", 'seed-dev-user-001' FROM "SavedLoot";
DROP TABLE "SavedLoot";
ALTER TABLE "new_SavedLoot" RENAME TO "SavedLoot";
CREATE UNIQUE INDEX "SavedLoot_opportunityId_key" ON "SavedLoot"("opportunityId");
CREATE INDEX "SavedLoot_userId_status_idx" ON "SavedLoot"("userId", "status");
CREATE INDEX "SavedLoot_userId_idx" ON "SavedLoot"("userId");
CREATE TABLE "new_SavedOpportunityFilter" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "filters" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SavedOpportunityFilter_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SavedOpportunityFilter" ("createdAt", "filters", "id", "name", "updatedAt", "userId") SELECT "createdAt", "filters", "id", "name", "updatedAt", 'seed-dev-user-001' FROM "SavedOpportunityFilter";
DROP TABLE "SavedOpportunityFilter";
ALTER TABLE "new_SavedOpportunityFilter" RENAME TO "SavedOpportunityFilter";
CREATE INDEX "SavedOpportunityFilter_userId_idx" ON "SavedOpportunityFilter"("userId");
CREATE TABLE "new_UserProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "profileType" TEXT NOT NULL DEFAULT 'PERSONAL',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "location" TEXT NOT NULL DEFAULT '',
    "businessType" TEXT NOT NULL DEFAULT '',
    "industry" TEXT NOT NULL DEFAULT '',
    "personalInterests" TEXT NOT NULL DEFAULT '[]',
    "businessInterests" TEXT NOT NULL DEFAULT '[]',
    "equipmentNeeds" TEXT NOT NULL DEFAULT '[]',
    "vehicleNeeds" TEXT NOT NULL DEFAULT '[]',
    "propertyGoals" TEXT NOT NULL DEFAULT '',
    "homeImprovementNeeds" TEXT NOT NULL DEFAULT '[]',
    "homePropertyGoals" TEXT NOT NULL DEFAULT '',
    "constructionInterests" TEXT NOT NULL DEFAULT '[]',
    "grantEligibilityTags" TEXT NOT NULL DEFAULT '[]',
    "incomeRange" TEXT,
    "creditComfort" TEXT NOT NULL DEFAULT 'MODERATE',
    "willingnessForms" TEXT NOT NULL DEFAULT 'MEDIUM',
    "maxPaperworkTolerance" TEXT NOT NULL DEFAULT 'MEDIUM',
    "maxContractTolerance" TEXT NOT NULL DEFAULT 'MEDIUM',
    "preferredCategories" TEXT NOT NULL DEFAULT '[]',
    "excludedCategories" TEXT NOT NULL DEFAULT '[]',
    "preferredEffortLevel" TEXT NOT NULL DEFAULT 'MEDIUM',
    "minimumEstimatedValue" REAL NOT NULL DEFAULT 0,
    "localRadiusMiles" INTEGER NOT NULL DEFAULT 50,
    "businessStage" TEXT NOT NULL DEFAULT 'STARTUP',
    "maxEffortLevel" TEXT NOT NULL DEFAULT 'MEDIUM',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserProfile" ("businessInterests", "businessStage", "businessType", "constructionInterests", "createdAt", "creditComfort", "equipmentNeeds", "excludedCategories", "grantEligibilityTags", "homeImprovementNeeds", "homePropertyGoals", "id", "incomeRange", "industry", "isActive", "localRadiusMiles", "location", "maxContractTolerance", "maxEffortLevel", "maxPaperworkTolerance", "minimumEstimatedValue", "name", "personalInterests", "preferredCategories", "preferredEffortLevel", "profileType", "propertyGoals", "updatedAt", "vehicleNeeds", "willingnessForms", "userId") SELECT "businessInterests", "businessStage", "businessType", "constructionInterests", "createdAt", "creditComfort", "equipmentNeeds", "excludedCategories", "grantEligibilityTags", "homeImprovementNeeds", "homePropertyGoals", "id", "incomeRange", "industry", "isActive", "localRadiusMiles", "location", "maxContractTolerance", "maxEffortLevel", "maxPaperworkTolerance", "minimumEstimatedValue", "name", "personalInterests", "preferredCategories", "preferredEffortLevel", "profileType", "propertyGoals", "updatedAt", "vehicleNeeds", "willingnessForms", 'seed-dev-user-001' FROM "UserProfile";
DROP TABLE "UserProfile";
ALTER TABLE "new_UserProfile" RENAME TO "UserProfile";
CREATE INDEX "UserProfile_userId_isActive_idx" ON "UserProfile"("userId", "isActive");
CREATE INDEX "UserProfile_userId_idx" ON "UserProfile"("userId");
CREATE TABLE "new_VaultDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "projectId" TEXT,
    "title" TEXT NOT NULL,
    "docType" TEXT NOT NULL DEFAULT 'OTHER',
    "filePath" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT 'user_upload',
    "sensitivityLevel" TEXT NOT NULL DEFAULT 'INTERNAL',
    "verificationStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "expirationDate" DATETIME,
    "notes" TEXT NOT NULL DEFAULT '',
    "tags" TEXT NOT NULL DEFAULT '[]',
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "encryptionImplemented" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "VaultDocument_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "VaultDocument_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_VaultDocument" ("createdAt", "currentVersion", "docType", "expirationDate", "filePath", "id", "notes", "profileId", "projectId", "sensitivityLevel", "source", "tags", "title", "updatedAt", "verificationStatus") SELECT "createdAt", "currentVersion", "docType", "expirationDate", "filePath", "id", "notes", "profileId", "projectId", "sensitivityLevel", "source", "tags", "title", "updatedAt", "verificationStatus" FROM "VaultDocument";
DROP TABLE "VaultDocument";
ALTER TABLE "new_VaultDocument" RENAME TO "VaultDocument";
CREATE INDEX "VaultDocument_profileId_docType_idx" ON "VaultDocument"("profileId", "docType");
CREATE INDEX "VaultDocument_expirationDate_idx" ON "VaultDocument"("expirationDate");
CREATE INDEX "VaultDocument_sensitivityLevel_idx" ON "VaultDocument"("sensitivityLevel");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- CreateIndex
CREATE INDEX "SecurityAuditEvent_userId_createdAt_idx" ON "SecurityAuditEvent"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SecurityAuditEvent_action_createdAt_idx" ON "SecurityAuditEvent"("action", "createdAt");

-- CreateIndex
CREATE INDEX "SecurityAuditEvent_outcome_createdAt_idx" ON "SecurityAuditEvent"("outcome", "createdAt");
