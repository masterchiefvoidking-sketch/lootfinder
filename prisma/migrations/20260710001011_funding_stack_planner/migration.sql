-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "name" TEXT NOT NULL,
    "projectType" TEXT NOT NULL DEFAULT 'CUSTOM',
    "description" TEXT NOT NULL DEFAULT '',
    "estimatedBudget" REAL NOT NULL DEFAULT 0,
    "location" TEXT NOT NULL DEFAULT '',
    "isBusiness" BOOLEAN NOT NULL DEFAULT false,
    "industry" TEXT NOT NULL DEFAULT '',
    "timeline" TEXT NOT NULL DEFAULT '',
    "currentFunding" REAL NOT NULL DEFAULT 0,
    "targetCompletionDate" DATETIME,
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "status" TEXT NOT NULL DEFAULT 'planning',
    "confidenceScore" REAL NOT NULL DEFAULT 50,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Project_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectBudget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "totalBudget" REAL NOT NULL DEFAULT 0,
    "confirmedFunding" REAL NOT NULL DEFAULT 0,
    "potentialFunding" REAL NOT NULL DEFAULT 0,
    "remainingGap" REAL NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectBudget_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FundingSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "opportunityId" TEXT,
    "sourceType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amount" REAL NOT NULL DEFAULT 0,
    "valueStatus" TEXT NOT NULL DEFAULT 'ESTIMATED',
    "applicationDeadline" DATETIME,
    "expectedPaymentDate" DATETIME,
    "reviewPeriodDays" INTEGER,
    "stackOrder" INTEGER NOT NULL DEFAULT 0,
    "cannotCombineWith" TEXT NOT NULL DEFAULT '[]',
    "notes" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FundingSource_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FundingSource_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FundingStack" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Default Stack',
    "equipmentCost" REAL NOT NULL DEFAULT 0,
    "estimatedOutOfPocket" REAL NOT NULL DEFAULT 0,
    "isRecommended" BOOLEAN NOT NULL DEFAULT false,
    "confidenceScore" REAL NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FundingStack_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FundingStackItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "stackId" TEXT NOT NULL,
    "fundingSourceId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "amount" REAL NOT NULL DEFAULT 0,
    "compatibility" TEXT NOT NULL DEFAULT 'REQUIRES_VERIFICATION',
    "compatibilityNote" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "FundingStackItem_stackId_fkey" FOREIGN KEY ("stackId") REFERENCES "FundingStack" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FundingStackItem_fundingSourceId_fkey" FOREIGN KEY ("fundingSourceId") REFERENCES "FundingSource" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CompatibilityCheck" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "sourceAId" TEXT NOT NULL,
    "sourceBId" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "evidence" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CompatibilityCheck_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FundingScenario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "scenarioType" TEXT NOT NULL DEFAULT 'CUSTOM',
    "name" TEXT NOT NULL,
    "estimatedMonthlyCost" REAL NOT NULL DEFAULT 0,
    "estimatedCashRequired" REAL NOT NULL DEFAULT 0,
    "estimatedIncentives" REAL NOT NULL DEFAULT 0,
    "estimatedProjectCost" REAL NOT NULL DEFAULT 0,
    "estimatedTimelineDays" INTEGER,
    "sourceIds" TEXT NOT NULL DEFAULT '[]',
    "notes" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FundingScenario_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "docType" TEXT NOT NULL DEFAULT 'OTHER',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "fundingSourceId" TEXT,
    "dueDate" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProjectDocument_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FundingRoadmap" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "stepOrder" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "dueDate" DATETIME,
    "isEditable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FundingRoadmap_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BudgetSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "totalBudget" REAL NOT NULL DEFAULT 0,
    "confirmedFunding" REAL NOT NULL DEFAULT 0,
    "potentialFunding" REAL NOT NULL DEFAULT 0,
    "remainingGap" REAL NOT NULL DEFAULT 0,
    "estimatedOutOfPocket" REAL NOT NULL DEFAULT 0,
    "snapshotData" TEXT NOT NULL DEFAULT '{}',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BudgetSnapshot_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Project_profileId_status_idx" ON "Project"("profileId", "status");

-- CreateIndex
CREATE INDEX "Project_projectType_idx" ON "Project"("projectType");

-- CreateIndex
CREATE INDEX "ProjectBudget_projectId_version_idx" ON "ProjectBudget"("projectId", "version");

-- CreateIndex
CREATE INDEX "FundingSource_projectId_sourceType_idx" ON "FundingSource"("projectId", "sourceType");

-- CreateIndex
CREATE INDEX "FundingSource_opportunityId_idx" ON "FundingSource"("opportunityId");

-- CreateIndex
CREATE INDEX "FundingStack_projectId_idx" ON "FundingStack"("projectId");

-- CreateIndex
CREATE INDEX "FundingStackItem_stackId_sortOrder_idx" ON "FundingStackItem"("stackId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "FundingStackItem_stackId_fundingSourceId_key" ON "FundingStackItem"("stackId", "fundingSourceId");

-- CreateIndex
CREATE INDEX "CompatibilityCheck_projectId_idx" ON "CompatibilityCheck"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "CompatibilityCheck_projectId_sourceAId_sourceBId_key" ON "CompatibilityCheck"("projectId", "sourceAId", "sourceBId");

-- CreateIndex
CREATE INDEX "FundingScenario_projectId_isActive_idx" ON "FundingScenario"("projectId", "isActive");

-- CreateIndex
CREATE INDEX "ProjectDocument_projectId_isCompleted_idx" ON "ProjectDocument"("projectId", "isCompleted");

-- CreateIndex
CREATE INDEX "FundingRoadmap_projectId_stepOrder_idx" ON "FundingRoadmap"("projectId", "stepOrder");

-- CreateIndex
CREATE INDEX "BudgetSnapshot_projectId_version_idx" ON "BudgetSnapshot"("projectId", "version");
