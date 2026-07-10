-- CreateTable
CREATE TABLE "IntelligenceSettings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "learningEnabled" BOOLEAN NOT NULL DEFAULT true,
    "learningPaused" BOOLEAN NOT NULL DEFAULT false,
    "disabledSignals" TEXT NOT NULL DEFAULT '[]',
    "excludedCategories" TEXT NOT NULL DEFAULT '[]',
    "excludedSourceIds" TEXT NOT NULL DEFAULT '[]',
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "LearnedPreferences" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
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
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "InteractionEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT,
    "type" TEXT NOT NULL,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InteractionEvent_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityOutcome" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "customLabel" TEXT,
    "valueCaptured" REAL,
    "timeInvestedMinutes" INTEGER,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OpportunityOutcome_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RecommendationFeedback" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "rating" TEXT NOT NULL,
    "explanation" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RecommendationFeedback_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IntelligenceGoal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "goalType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "targetValue" REAL,
    "currentValue" REAL NOT NULL DEFAULT 0,
    "period" TEXT NOT NULL DEFAULT 'monthly',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "InteractionEvent_type_createdAt_idx" ON "InteractionEvent"("type", "createdAt");

-- CreateIndex
CREATE INDEX "InteractionEvent_opportunityId_idx" ON "InteractionEvent"("opportunityId");

-- CreateIndex
CREATE INDEX "OpportunityOutcome_opportunityId_idx" ON "OpportunityOutcome"("opportunityId");

-- CreateIndex
CREATE INDEX "OpportunityOutcome_outcome_idx" ON "OpportunityOutcome"("outcome");

-- CreateIndex
CREATE INDEX "RecommendationFeedback_opportunityId_idx" ON "RecommendationFeedback"("opportunityId");

-- CreateIndex
CREATE INDEX "RecommendationFeedback_rating_idx" ON "RecommendationFeedback"("rating");
