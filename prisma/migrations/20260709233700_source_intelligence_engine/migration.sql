-- CreateTable
CREATE TABLE "SourceMetrics" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "totalOpportunities" INTEGER NOT NULL DEFAULT 0,
    "approvedOpportunities" INTEGER NOT NULL DEFAULT 0,
    "rejectedOpportunities" INTEGER NOT NULL DEFAULT 0,
    "scamFlags" INTEGER NOT NULL DEFAULT 0,
    "averageLootScore" REAL NOT NULL DEFAULT 0,
    "averageUserRating" REAL NOT NULL DEFAULT 0,
    "averageValue" REAL NOT NULL DEFAULT 0,
    "highestValueFound" REAL NOT NULL DEFAULT 0,
    "avgDaysBetweenFinds" REAL NOT NULL DEFAULT 0,
    "winRate" REAL NOT NULL DEFAULT 0,
    "averagePaperwork" REAL NOT NULL DEFAULT 0,
    "averageEffort" REAL NOT NULL DEFAULT 0,
    "averageRoiEstimate" REAL NOT NULL DEFAULT 0,
    "intelligenceScore" REAL NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SourceMetrics_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "field" TEXT NOT NULL DEFAULT '',
    "previousValue" TEXT NOT NULL DEFAULT '',
    "newValue" TEXT NOT NULL DEFAULT '',
    "explanation" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SourceHistory_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceRelationship" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "parentId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "relationType" TEXT NOT NULL DEFAULT 'RELATED',
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SourceRelationship_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SourceRelationship_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceRecommendation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "score" REAL NOT NULL DEFAULT 0,
    "explanation" TEXT NOT NULL,
    "factors" TEXT NOT NULL DEFAULT '[]',
    "isDismissed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SourceRecommendation_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceHealth" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "healthScore" REAL NOT NULL DEFAULT 0,
    "productivityRank" INTEGER NOT NULL DEFAULT 0,
    "trustScore" REAL NOT NULL DEFAULT 0,
    "growthRate" REAL NOT NULL DEFAULT 0,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "snapshotData" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SourceHealth_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceVerification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "verifiedBy" TEXT NOT NULL DEFAULT 'system',
    "voteType" TEXT NOT NULL DEFAULT 'neutral',
    "notes" TEXT NOT NULL DEFAULT '',
    "isModerated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SourceVerification_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceReview" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "discoveryMethod" TEXT NOT NULL DEFAULT 'MANUAL_ADDITION',
    "primaryCategory" TEXT,
    "country" TEXT NOT NULL DEFAULT '',
    "stateProvince" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "organization" TEXT NOT NULL DEFAULT '',
    "orgType" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewNotes" TEXT NOT NULL DEFAULT '',
    "duplicateOfId" TEXT,
    "approvedSourceId" TEXT,
    "submittedData" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Source" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "category" TEXT,
    "url" TEXT,
    "description" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "collectionMethod" TEXT NOT NULL DEFAULT 'MANUAL_IMPORT',
    "updateFrequency" TEXT NOT NULL DEFAULT 'MANUAL',
    "trustLevel" TEXT NOT NULL DEFAULT 'MEDIUM',
    "geographicScope" TEXT NOT NULL DEFAULT '',
    "termsRules" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "connectorId" TEXT,
    "country" TEXT NOT NULL DEFAULT '',
    "stateProvince" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "county" TEXT NOT NULL DEFAULT '',
    "zipCoverage" TEXT NOT NULL DEFAULT '[]',
    "serviceArea" TEXT NOT NULL DEFAULT '',
    "primaryCategory" TEXT,
    "categories" TEXT NOT NULL DEFAULT '[]',
    "organization" TEXT NOT NULL DEFAULT '',
    "orgType" TEXT,
    "reputation" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "popularity" INTEGER NOT NULL DEFAULT 0,
    "authRequired" BOOLEAN NOT NULL DEFAULT false,
    "apiAvailable" BOOLEAN NOT NULL DEFAULT false,
    "rssAvailable" BOOLEAN NOT NULL DEFAULT false,
    "manualOnly" BOOLEAN NOT NULL DEFAULT false,
    "lastCheckedAt" DATETIME,
    "nextCheckAt" DATETIME,
    "termsOfUse" TEXT NOT NULL DEFAULT '',
    "allowedMethods" TEXT NOT NULL DEFAULT '[]',
    "frequencyLimit" TEXT NOT NULL DEFAULT '',
    "manualReviewRequired" BOOLEAN NOT NULL DEFAULT true,
    "complianceStatus" TEXT NOT NULL DEFAULT 'NEEDS_REVIEW',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Source" ("category", "collectionMethod", "connectorId", "createdAt", "description", "geographicScope", "id", "isActive", "isVerified", "name", "notes", "termsRules", "trustLevel", "type", "updateFrequency", "updatedAt", "url") SELECT "category", "collectionMethod", "connectorId", "createdAt", "description", "geographicScope", "id", "isActive", "isVerified", "name", "notes", "termsRules", "trustLevel", "type", "updateFrequency", "updatedAt", "url" FROM "Source";
DROP TABLE "Source";
ALTER TABLE "new_Source" RENAME TO "Source";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "SourceMetrics_sourceId_key" ON "SourceMetrics"("sourceId");

-- CreateIndex
CREATE INDEX "SourceHistory_sourceId_createdAt_idx" ON "SourceHistory"("sourceId", "createdAt");

-- CreateIndex
CREATE INDEX "SourceRelationship_parentId_idx" ON "SourceRelationship"("parentId");

-- CreateIndex
CREATE INDEX "SourceRelationship_childId_idx" ON "SourceRelationship"("childId");

-- CreateIndex
CREATE UNIQUE INDEX "SourceRelationship_parentId_childId_key" ON "SourceRelationship"("parentId", "childId");

-- CreateIndex
CREATE INDEX "SourceRecommendation_sourceId_score_idx" ON "SourceRecommendation"("sourceId", "score");

-- CreateIndex
CREATE INDEX "SourceHealth_sourceId_createdAt_idx" ON "SourceHealth"("sourceId", "createdAt");

-- CreateIndex
CREATE INDEX "SourceVerification_sourceId_idx" ON "SourceVerification"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "SourceReview_approvedSourceId_key" ON "SourceReview"("approvedSourceId");

-- CreateIndex
CREATE INDEX "SourceReview_status_idx" ON "SourceReview"("status");
