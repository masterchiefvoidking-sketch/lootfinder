-- CreateTable
CREATE TABLE "RadarWatchlist" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT '',
    "filters" TEXT NOT NULL DEFAULT '{}',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastCheckedAt" DATETIME,
    "itemCount" INTEGER NOT NULL DEFAULT 0,
    "alertCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RadarWatchlist_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RadarWatchItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "watchlistId" TEXT NOT NULL,
    "opportunityId" TEXT,
    "sourceId" TEXT,
    "listingId" TEXT,
    "title" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RadarWatchItem_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "RadarWatchlist" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RadarWatchItem_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "RadarWatchItem_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RadarEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "watchlistId" TEXT,
    "opportunityId" TEXT,
    "changeType" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'USEFUL',
    "priorityScore" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "recommendation" TEXT NOT NULL DEFAULT '',
    "impact" TEXT NOT NULL DEFAULT '',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isSuppressed" BOOLEAN NOT NULL DEFAULT false,
    "isDelivered" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RadarEvent_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "RadarWatchlist" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "RadarEvent_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityDiff" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "radarEventId" TEXT,
    "field" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "beforeValue" TEXT NOT NULL DEFAULT '',
    "afterValue" TEXT NOT NULL DEFAULT '',
    "changeAmount" REAL,
    "impact" TEXT NOT NULL DEFAULT '',
    "diffType" TEXT NOT NULL DEFAULT 'modified',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OpportunityDiff_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OpportunityDiff_radarEventId_fkey" FOREIGN KEY ("radarEventId") REFERENCES "RadarEvent" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RadarTrend" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "category" TEXT NOT NULL DEFAULT '',
    "metric" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "observationType" TEXT NOT NULL DEFAULT 'HISTORICAL',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "value" REAL NOT NULL DEFAULT 0,
    "changePercent" REAL NOT NULL DEFAULT 0,
    "period" TEXT NOT NULL DEFAULT '30d',
    "recordedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "RadarDigest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "digestMode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '{}',
    "summary" TEXT NOT NULL DEFAULT '',
    "eventCount" INTEGER NOT NULL DEFAULT 0,
    "deliveredAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RadarDigest_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RadarRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "watchlistId" TEXT,
    "name" TEXT NOT NULL,
    "condition" TEXT NOT NULL DEFAULT '{}',
    "explanation" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RadarRule_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "RadarRule_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "RadarWatchlist" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AlertHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "radarEventId" TEXT NOT NULL,
    "profileId" TEXT,
    "deliveredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "channel" TEXT NOT NULL DEFAULT 'in_app',
    "wasSuppressed" BOOLEAN NOT NULL DEFAULT false,
    "snoozedUntil" DATETIME,
    "digestMode" TEXT,
    CONSTRAINT "AlertHistory_radarEventId_fkey" FOREIGN KEY ("radarEventId") REFERENCES "RadarEvent" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ChangeSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "snapshot" TEXT NOT NULL DEFAULT '{}',
    "capturedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChangeSnapshot_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "snapshot" TEXT NOT NULL DEFAULT '{}',
    "capturedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SourceSnapshot_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RadarSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "digestMode" TEXT NOT NULL DEFAULT 'DAILY_SUMMARY',
    "quietHoursMode" TEXT NOT NULL DEFAULT 'OFF',
    "quietStartHour" INTEGER NOT NULL DEFAULT 22,
    "quietEndHour" INTEGER NOT NULL DEFAULT 7,
    "minValueThreshold" REAL NOT NULL DEFAULT 0,
    "maxDistanceMiles" INTEGER NOT NULL DEFAULT 0,
    "maxPaperworkHours" REAL NOT NULL DEFAULT 0,
    "verifiedOnly" BOOLEAN NOT NULL DEFAULT false,
    "emergencyOnly" BOOLEAN NOT NULL DEFAULT false,
    "customSchedule" TEXT NOT NULL DEFAULT '{}',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RadarSettings_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "RadarWatchlist_profileId_isActive_idx" ON "RadarWatchlist"("profileId", "isActive");

-- CreateIndex
CREATE INDEX "RadarWatchlist_category_idx" ON "RadarWatchlist"("category");

-- CreateIndex
CREATE INDEX "RadarWatchItem_watchlistId_idx" ON "RadarWatchItem"("watchlistId");

-- CreateIndex
CREATE INDEX "RadarWatchItem_opportunityId_idx" ON "RadarWatchItem"("opportunityId");

-- CreateIndex
CREATE INDEX "RadarEvent_severity_createdAt_idx" ON "RadarEvent"("severity", "createdAt");

-- CreateIndex
CREATE INDEX "RadarEvent_opportunityId_createdAt_idx" ON "RadarEvent"("opportunityId", "createdAt");

-- CreateIndex
CREATE INDEX "RadarEvent_watchlistId_createdAt_idx" ON "RadarEvent"("watchlistId", "createdAt");

-- CreateIndex
CREATE INDEX "RadarEvent_isRead_priorityScore_idx" ON "RadarEvent"("isRead", "priorityScore");

-- CreateIndex
CREATE INDEX "OpportunityDiff_opportunityId_createdAt_idx" ON "OpportunityDiff"("opportunityId", "createdAt");

-- CreateIndex
CREATE INDEX "OpportunityDiff_radarEventId_idx" ON "OpportunityDiff"("radarEventId");

-- CreateIndex
CREATE INDEX "RadarTrend_category_recordedAt_idx" ON "RadarTrend"("category", "recordedAt");

-- CreateIndex
CREATE INDEX "RadarTrend_profileId_idx" ON "RadarTrend"("profileId");

-- CreateIndex
CREATE INDEX "RadarDigest_profileId_digestMode_createdAt_idx" ON "RadarDigest"("profileId", "digestMode", "createdAt");

-- CreateIndex
CREATE INDEX "RadarRule_profileId_isActive_idx" ON "RadarRule"("profileId", "isActive");

-- CreateIndex
CREATE INDEX "RadarRule_watchlistId_idx" ON "RadarRule"("watchlistId");

-- CreateIndex
CREATE INDEX "AlertHistory_profileId_deliveredAt_idx" ON "AlertHistory"("profileId", "deliveredAt");

-- CreateIndex
CREATE INDEX "AlertHistory_radarEventId_idx" ON "AlertHistory"("radarEventId");

-- CreateIndex
CREATE INDEX "ChangeSnapshot_opportunityId_capturedAt_idx" ON "ChangeSnapshot"("opportunityId", "capturedAt");

-- CreateIndex
CREATE INDEX "SourceSnapshot_sourceId_capturedAt_idx" ON "SourceSnapshot"("sourceId", "capturedAt");

-- CreateIndex
CREATE UNIQUE INDEX "RadarSettings_profileId_key" ON "RadarSettings"("profileId");
