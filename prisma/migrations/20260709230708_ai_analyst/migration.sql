-- CreateTable
CREATE TABLE "OpportunityAnalysis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "confidenceScore" INTEGER NOT NULL,
    "recommendation" TEXT NOT NULL,
    "lootScore" INTEGER NOT NULL DEFAULT 0,
    "previousLootScore" INTEGER,
    "scoreDelta" INTEGER,
    "analysisData" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OpportunityAnalysis_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "OpportunityAnalysis_opportunityId_createdAt_idx" ON "OpportunityAnalysis"("opportunityId", "createdAt");
