-- CreateTable
CREATE TABLE "FinancialEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "opportunityId" TEXT,
    "eventType" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ESTIMATED',
    "description" TEXT NOT NULL DEFAULT '',
    "eventDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FinancialEvent_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "FinancialEvent_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IncomeRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "opportunityId" TEXT,
    "category" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ESTIMATED',
    "sourceName" TEXT NOT NULL DEFAULT '',
    "submissionDate" DATETIME,
    "approvalDate" DATETIME,
    "paymentDate" DATETIME,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IncomeRecord_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "IncomeRecord_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SavingsRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "opportunityId" TEXT,
    "category" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ESTIMATED',
    "description" TEXT NOT NULL DEFAULT '',
    "redeemedAt" DATETIME,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SavingsRecord_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "SavingsRecord_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AssetRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "opportunityId" TEXT,
    "assetType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "estimatedMarketValue" REAL NOT NULL DEFAULT 0,
    "purchasePrice" REAL NOT NULL DEFAULT 0,
    "estimatedSavings" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'ESTIMATED',
    "acquisitionDate" DATETIME,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AssetRecord_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AssetRecord_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Evidence" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT,
    "incomeRecordId" TEXT,
    "savingsRecordId" TEXT,
    "assetRecordId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "filePath" TEXT NOT NULL DEFAULT '',
    "linkUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Evidence_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Evidence_incomeRecordId_fkey" FOREIGN KEY ("incomeRecordId") REFERENCES "IncomeRecord" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Evidence_savingsRecordId_fkey" FOREIGN KEY ("savingsRecordId") REFERENCES "SavingsRecord" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Evidence_assetRecordId_fkey" FOREIGN KEY ("assetRecordId") REFERENCES "AssetRecord" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ROIHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "period" TEXT NOT NULL DEFAULT 'MONTHLY',
    "estimatedRoi" REAL NOT NULL DEFAULT 0,
    "confirmedRoi" REAL NOT NULL DEFAULT 0,
    "estimatedSavings" REAL NOT NULL DEFAULT 0,
    "confirmedSavings" REAL NOT NULL DEFAULT 0,
    "moneyEarned" REAL NOT NULL DEFAULT 0,
    "moneyInvested" REAL NOT NULL DEFAULT 0,
    "hoursInvested" REAL NOT NULL DEFAULT 0,
    "applicationsSubmitted" INTEGER NOT NULL DEFAULT 0,
    "applicationsWon" INTEGER NOT NULL DEFAULT 0,
    "approvalRate" REAL NOT NULL DEFAULT 0,
    "returnPerHour" REAL NOT NULL DEFAULT 0,
    "snapshotData" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ROIHistory_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WealthGoal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "goalType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "targetValue" REAL,
    "currentValue" REAL NOT NULL DEFAULT 0,
    "period" TEXT NOT NULL DEFAULT 'yearly',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WealthGoal_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Achievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "valueAtUnlock" REAL,
    "unlockedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    CONSTRAINT "Achievement_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PortfolioSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "period" TEXT NOT NULL DEFAULT 'MONTHLY',
    "lifetimeValue" REAL NOT NULL DEFAULT 0,
    "moneyEarned" REAL NOT NULL DEFAULT 0,
    "moneySaved" REAL NOT NULL DEFAULT 0,
    "assetsValue" REAL NOT NULL DEFAULT 0,
    "confirmedValue" REAL NOT NULL DEFAULT 0,
    "estimatedValue" REAL NOT NULL DEFAULT 0,
    "hoursInvested" REAL NOT NULL DEFAULT 0,
    "snapshotData" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PortfolioSnapshot_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "FinancialEvent_profileId_eventDate_idx" ON "FinancialEvent"("profileId", "eventDate");

-- CreateIndex
CREATE INDEX "FinancialEvent_opportunityId_idx" ON "FinancialEvent"("opportunityId");

-- CreateIndex
CREATE INDEX "FinancialEvent_status_eventDate_idx" ON "FinancialEvent"("status", "eventDate");

-- CreateIndex
CREATE INDEX "FinancialEvent_eventType_eventDate_idx" ON "FinancialEvent"("eventType", "eventDate");

-- CreateIndex
CREATE INDEX "IncomeRecord_profileId_status_idx" ON "IncomeRecord"("profileId", "status");

-- CreateIndex
CREATE INDEX "IncomeRecord_opportunityId_idx" ON "IncomeRecord"("opportunityId");

-- CreateIndex
CREATE INDEX "IncomeRecord_paymentDate_idx" ON "IncomeRecord"("paymentDate");

-- CreateIndex
CREATE INDEX "SavingsRecord_profileId_status_idx" ON "SavingsRecord"("profileId", "status");

-- CreateIndex
CREATE INDEX "SavingsRecord_opportunityId_idx" ON "SavingsRecord"("opportunityId");

-- CreateIndex
CREATE INDEX "AssetRecord_profileId_idx" ON "AssetRecord"("profileId");

-- CreateIndex
CREATE INDEX "AssetRecord_opportunityId_idx" ON "AssetRecord"("opportunityId");

-- CreateIndex
CREATE INDEX "Evidence_opportunityId_idx" ON "Evidence"("opportunityId");

-- CreateIndex
CREATE INDEX "ROIHistory_profileId_period_createdAt_idx" ON "ROIHistory"("profileId", "period", "createdAt");

-- CreateIndex
CREATE INDEX "WealthGoal_profileId_isActive_idx" ON "WealthGoal"("profileId", "isActive");

-- CreateIndex
CREATE INDEX "Achievement_profileId_idx" ON "Achievement"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "Achievement_profileId_type_key" ON "Achievement"("profileId", "type");

-- CreateIndex
CREATE INDEX "PortfolioSnapshot_profileId_period_createdAt_idx" ON "PortfolioSnapshot"("profileId", "period", "createdAt");
