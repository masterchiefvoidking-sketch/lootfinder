-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "location" TEXT NOT NULL DEFAULT '',
    "businessType" TEXT NOT NULL DEFAULT '',
    "industry" TEXT NOT NULL DEFAULT '',
    "incomeRange" TEXT,
    "creditComfort" TEXT NOT NULL DEFAULT 'MODERATE',
    "willingnessForms" TEXT NOT NULL DEFAULT 'MEDIUM',
    "businessStage" TEXT NOT NULL DEFAULT 'STARTUP',
    "equipmentNeeds" TEXT NOT NULL DEFAULT '[]',
    "vehicleNeeds" TEXT NOT NULL DEFAULT '[]',
    "homePropertyGoals" TEXT NOT NULL DEFAULT '',
    "constructionInterests" TEXT NOT NULL DEFAULT '[]',
    "grantEligibilityTags" TEXT NOT NULL DEFAULT '[]',
    "maxEffortLevel" TEXT NOT NULL DEFAULT 'MEDIUM',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Source" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "url" TEXT,
    "description" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Opportunity" (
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Opportunity_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityScore" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "totalScore" INTEGER NOT NULL,
    "valueScore" INTEGER NOT NULL,
    "easeScore" INTEGER NOT NULL,
    "legitimacyScore" INTEGER NOT NULL,
    "urgencyScore" INTEGER NOT NULL,
    "matchScore" INTEGER NOT NULL,
    "competitionScore" INTEGER NOT NULL,
    "paperworkScore" INTEGER NOT NULL,
    "burdenScore" INTEGER NOT NULL,
    "upfrontScore" INTEGER NOT NULL,
    "scamScore" INTEGER NOT NULL,
    "repeatScore" INTEGER NOT NULL,
    "explanation" TEXT NOT NULL,
    "assumptions" TEXT NOT NULL DEFAULT '[]',
    "missingData" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OpportunityScore_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RiskFlag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RiskFlag_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ActionStep" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isMinimalPath" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ActionStep_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SavedLoot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SavedLoot_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Alert_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SearchRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT,
    "query" TEXT NOT NULL DEFAULT '',
    "resultCount" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SearchRun_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT,
    "filename" TEXT,
    "itemCount" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ImportBatch_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "OpportunityScore_opportunityId_key" ON "OpportunityScore"("opportunityId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedLoot_opportunityId_key" ON "SavedLoot"("opportunityId");
