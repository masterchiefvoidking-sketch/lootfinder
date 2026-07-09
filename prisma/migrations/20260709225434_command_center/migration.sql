-- CreateTable
CREATE TABLE "TimelineEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TimelineEvent_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Reminder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT,
    "title" TEXT NOT NULL,
    "dueAt" DATETIME NOT NULL,
    "recurrence" TEXT NOT NULL DEFAULT 'NONE',
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "notifyDashboard" BOOLEAN NOT NULL DEFAULT true,
    "notifyEmail" BOOLEAN NOT NULL DEFAULT false,
    "notifyPush" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Reminder_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ChecklistItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ChecklistItem_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "isPrivate" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OpportunityNote_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityAttachment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL DEFAULT '',
    "size" INTEGER NOT NULL DEFAULT 0,
    "storagePath" TEXT NOT NULL DEFAULT '',
    "linkUrl" TEXT,
    "type" TEXT NOT NULL DEFAULT 'OTHER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OpportunityAttachment_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityTag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    CONSTRAINT "OpportunityTag_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RequiredDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isCollected" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RequiredDocument_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SavedOpportunityFilter" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "filters" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Opportunity" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    CONSTRAINT "Opportunity_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Opportunity" ("category", "competitionLevel", "contractBurden", "createdAt", "deadline", "effortLevel", "eligibility", "estimatedValue", "fakeGrantLanguage", "hasHiddenSubscription", "hasLongContract", "hasVagueTerms", "hasVerifiedOrg", "id", "isOfficialSource", "locationLimits", "paperworkBurden", "predatoryApr", "recommendedAction", "repeatability", "requiresPersonalGuarantee", "requiresSensitiveInfo", "requiresUpfrontFee", "riskLevel", "scamRisk", "sourceId", "sourceUrl", "summary", "title", "updatedAt", "upfrontCost") SELECT "category", "competitionLevel", "contractBurden", "createdAt", "deadline", "effortLevel", "eligibility", "estimatedValue", "fakeGrantLanguage", "hasHiddenSubscription", "hasLongContract", "hasVagueTerms", "hasVerifiedOrg", "id", "isOfficialSource", "locationLimits", "paperworkBurden", "predatoryApr", "recommendedAction", "repeatability", "requiresPersonalGuarantee", "requiresSensitiveInfo", "requiresUpfrontFee", "riskLevel", "scamRisk", "sourceId", "sourceUrl", "summary", "title", "updatedAt", "upfrontCost" FROM "Opportunity";
DROP TABLE "Opportunity";
ALTER TABLE "new_Opportunity" RENAME TO "Opportunity";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "TimelineEvent_opportunityId_createdAt_idx" ON "TimelineEvent"("opportunityId", "createdAt");

-- CreateIndex
CREATE INDEX "Reminder_dueAt_isCompleted_idx" ON "Reminder"("dueAt", "isCompleted");

-- CreateIndex
CREATE INDEX "Reminder_opportunityId_idx" ON "Reminder"("opportunityId");

-- CreateIndex
CREATE INDEX "ChecklistItem_opportunityId_order_idx" ON "ChecklistItem"("opportunityId", "order");

-- CreateIndex
CREATE INDEX "OpportunityNote_opportunityId_idx" ON "OpportunityNote"("opportunityId");

-- CreateIndex
CREATE INDEX "OpportunityAttachment_opportunityId_idx" ON "OpportunityAttachment"("opportunityId");

-- CreateIndex
CREATE INDEX "OpportunityTag_name_idx" ON "OpportunityTag"("name");

-- CreateIndex
CREATE UNIQUE INDEX "OpportunityTag_opportunityId_name_key" ON "OpportunityTag"("opportunityId", "name");

-- CreateIndex
CREATE INDEX "RequiredDocument_opportunityId_idx" ON "RequiredDocument"("opportunityId");

-- Migrate pipeline stage values
UPDATE "SavedLoot" SET "status" = CASE "status"
  WHEN 'WORTH_REVIEWING' THEN 'REVIEWED'
  WHEN 'APPLY' THEN 'APPLYING'
  WHEN 'REJECTED' THEN 'LOST'
  WHEN 'IGNORE' THEN 'ARCHIVED'
  WHEN 'SCAM_BAD_DEAL' THEN 'ARCHIVED'
  ELSE "status"
END;
