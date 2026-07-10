-- CreateTable
CREATE TABLE "ImportDraft" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    CONSTRAINT "ImportDraft_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ImportDraft_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SavedSearch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "reminderNotes" TEXT NOT NULL DEFAULT '',
    "lastCheckedAt" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sourceId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SavedSearch_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ImportBatch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT,
    "filename" TEXT,
    "itemCount" INTEGER NOT NULL DEFAULT 0,
    "importMethod" TEXT NOT NULL DEFAULT 'MANUAL_ADD',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ImportBatch_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ImportBatch" ("createdAt", "filename", "id", "itemCount", "notes", "sourceId") SELECT "createdAt", "filename", "id", "itemCount", "notes", "sourceId" FROM "ImportBatch";
DROP TABLE "ImportBatch";
ALTER TABLE "new_ImportBatch" RENAME TO "ImportBatch";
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Source" ("createdAt", "description", "id", "isVerified", "name", "type", "url") SELECT "createdAt", "description", "id", "isVerified", "name", "type", "url" FROM "Source";
DROP TABLE "Source";
ALTER TABLE "new_Source" RENAME TO "Source";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "ImportDraft_approvedOpportunityId_key" ON "ImportDraft"("approvedOpportunityId");
