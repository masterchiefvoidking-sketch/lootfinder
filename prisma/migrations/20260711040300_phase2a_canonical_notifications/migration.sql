-- Phase 2A: Canonical Notifications

-- New enums are handled by Prisma schema; SQLite stores as TEXT.

-- Notification table expansion
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "profileId" TEXT,
    "type" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'SYSTEM',
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "sourceType" TEXT,
    "sourceId" TEXT,
    "actionUrl" TEXT,
    "actionLabel" TEXT,
    "dedupeKey" TEXT,
    "opportunityId" TEXT,
    "legacySourceId" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" DATETIME,
    "snoozedUntil" DATETIME,
    "dismissedAt" DATETIME,
    "archivedAt" DATETIME,
    "expiresAt" DATETIME,
    "occurredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isSuppressed" BOOLEAN NOT NULL DEFAULT false,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "migratedFrom" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Notification_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Notification_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

INSERT INTO "new_Notification" (
    "id", "userId", "profileId", "type", "category", "priority", "title", "message",
    "sourceType", "sourceId", "opportunityId", "legacySourceId", "isRead", "readAt",
    "isSuppressed", "occurredAt", "createdAt", "updatedAt", "migratedFrom"
)
SELECT
    n."id",
    n."userId",
    NULL,
    n."type",
    CASE n."type"
        WHEN 'DEADLINE_SOON' THEN 'DEADLINE'
        WHEN 'FOLLOW_UP_DUE' THEN 'DEADLINE'
        WHEN 'SOURCE_NEEDS_REVIEW' THEN 'CONNECTOR'
        WHEN 'RISK_DISCOVERED' THEN 'OPPORTUNITY'
        ELSE 'OPPORTUNITY'
    END,
    CASE n."type"
        WHEN 'LEGENDARY_LOOT' THEN 'CRITICAL'
        WHEN 'HIGH_VALUE_FOUND' THEN 'HIGH'
        WHEN 'DEADLINE_SOON' THEN 'HIGH'
        WHEN 'RISK_DISCOVERED' THEN 'HIGH'
        ELSE 'MEDIUM'
    END,
    n."title",
    n."message",
    CASE WHEN n."opportunityId" IS NOT NULL THEN 'OPPORTUNITY' ELSE NULL END,
    n."opportunityId",
    n."opportunityId",
    n."sourceId",
    n."isRead",
    CASE WHEN n."isRead" = 1 THEN n."createdAt" ELSE NULL END,
    n."isSuppressed",
    n."createdAt",
    n."createdAt",
    n."createdAt",
    'automation.Notification'
FROM "Notification" n;

DROP TABLE "Notification";
ALTER TABLE "new_Notification" RENAME TO "Notification";

CREATE UNIQUE INDEX "Notification_userId_dedupeKey_key" ON "Notification"("userId", "dedupeKey");
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");
CREATE INDEX "Notification_userId_archivedAt_idx" ON "Notification"("userId", "archivedAt");
CREATE INDEX "Notification_userId_dismissedAt_idx" ON "Notification"("userId", "dismissedAt");
CREATE INDEX "Notification_userId_snoozedUntil_idx" ON "Notification"("userId", "snoozedUntil");
CREATE INDEX "Notification_userId_category_createdAt_idx" ON "Notification"("userId", "category", "createdAt");
CREATE INDEX "Notification_userId_priority_createdAt_idx" ON "Notification"("userId", "priority", "createdAt");
CREATE INDEX "Notification_userId_expiresAt_idx" ON "Notification"("userId", "expiresAt");
CREATE INDEX "Notification_type_idx" ON "Notification"("type");

-- Migrate Alert records into Notification
INSERT INTO "Notification" (
    "id", "userId", "type", "category", "priority", "title", "message",
    "sourceType", "sourceId", "opportunityId", "actionUrl", "isRead", "readAt",
    "occurredAt", "createdAt", "updatedAt", "migratedFrom", "dedupeKey"
)
SELECT
    'alert-' || a."id",
    o."userId",
    CASE a."type"
        WHEN 'DEADLINE_SOON' THEN 'DEADLINE_APPROACHING'
        WHEN 'HIGH_SCORE' THEN 'OPPORTUNITY_DISCOVERED'
        ELSE 'OPPORTUNITY_DISCOVERED'
    END,
    CASE a."type"
        WHEN 'DEADLINE_SOON' THEN 'DEADLINE'
        ELSE 'OPPORTUNITY'
    END,
    CASE a."type"
        WHEN 'DEADLINE_SOON' THEN 'HIGH'
        WHEN 'HIGH_SCORE' THEN 'HIGH'
        ELSE 'MEDIUM'
    END,
    a."title",
    a."message",
    'OPPORTUNITY',
    a."opportunityId",
    a."opportunityId",
    CASE WHEN a."opportunityId" IS NOT NULL THEN '/opportunities/' || a."opportunityId" ELSE NULL END,
    a."isRead",
    CASE WHEN a."isRead" = 1 THEN a."createdAt" ELSE NULL END,
    a."createdAt",
    a."createdAt",
    a."createdAt",
    'Alert',
    'alert:' || a."id"
FROM "Alert" a
LEFT JOIN "Opportunity" o ON o."id" = a."opportunityId"
WHERE o."userId" IS NOT NULL;

-- Migrate ExecutiveNotification
INSERT INTO "Notification" (
    "id", "userId", "profileId", "type", "category", "priority", "title", "message",
    "sourceType", "sourceId", "actionUrl", "isRead", "readAt", "snoozedUntil", "dismissedAt",
    "occurredAt", "createdAt", "updatedAt", "migratedFrom", "dedupeKey", "metadata"
)
SELECT
    'ecc-' || e."id",
    p."userId",
    e."profileId",
    'SYSTEM_NOTICE',
    CASE
        WHEN e."category" IN ('deadline', 'DEADLINE') THEN 'DEADLINE'
        WHEN e."category" IN ('risk', 'RISK') THEN 'OPPORTUNITY'
        ELSE 'SYSTEM'
    END,
    e."priority",
    e."title",
    e."message",
    CASE WHEN e."relatedId" != '' THEN 'OPPORTUNITY' ELSE NULL END,
    CASE WHEN e."relatedId" != '' THEN e."relatedId" ELSE NULL END,
    CASE WHEN e."relatedId" != '' THEN '/opportunities/' || e."relatedId" ELSE NULL END,
    e."isRead",
    CASE WHEN e."isRead" = 1 THEN e."createdAt" ELSE NULL END,
    e."snoozedUntil",
    CASE WHEN e."isDismissed" = 1 THEN e."createdAt" ELSE NULL END,
    e."createdAt",
    e."createdAt",
    e."createdAt",
    'ExecutiveNotification',
    'ecc:' || e."id",
    json_object('relatedType', e."relatedType", 'category', e."category")
FROM "ExecutiveNotification" e
LEFT JOIN "UserProfile" p ON p."id" = e."profileId"
WHERE p."userId" IS NOT NULL;

CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "category" TEXT,
    "type" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "minimumPriority" TEXT,
    "includeInDigest" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "NotificationPreference_userId_idx" ON "NotificationPreference"("userId");
CREATE UNIQUE INDEX "NotificationPreference_userId_category_type_key" ON "NotificationPreference"("userId", "category", "type");

PRAGMA foreign_keys=ON;
