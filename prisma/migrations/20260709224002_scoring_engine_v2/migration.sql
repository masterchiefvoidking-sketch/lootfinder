-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_OpportunityScore" (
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
    "locationScore" INTEGER NOT NULL DEFAULT 5,
    "businessRelevanceScore" INTEGER NOT NULL DEFAULT 5,
    "riskPenaltyTotal" INTEGER NOT NULL DEFAULT 0,
    "scoreBand" TEXT NOT NULL DEFAULT '',
    "recommendedAction" TEXT NOT NULL DEFAULT 'save',
    "explanation" TEXT NOT NULL,
    "assumptions" TEXT NOT NULL DEFAULT '[]',
    "missingData" TEXT NOT NULL DEFAULT '[]',
    "auditData" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OpportunityScore_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_OpportunityScore" ("assumptions", "burdenScore", "competitionScore", "createdAt", "easeScore", "explanation", "id", "legitimacyScore", "matchScore", "missingData", "opportunityId", "paperworkScore", "repeatScore", "scamScore", "totalScore", "updatedAt", "upfrontScore", "urgencyScore", "valueScore") SELECT "assumptions", "burdenScore", "competitionScore", "createdAt", "easeScore", "explanation", "id", "legitimacyScore", "matchScore", "missingData", "opportunityId", "paperworkScore", "repeatScore", "scamScore", "totalScore", "updatedAt", "upfrontScore", "urgencyScore", "valueScore" FROM "OpportunityScore";
DROP TABLE "OpportunityScore";
ALTER TABLE "new_OpportunityScore" RENAME TO "OpportunityScore";
CREATE UNIQUE INDEX "OpportunityScore_opportunityId_key" ON "OpportunityScore"("opportunityId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
