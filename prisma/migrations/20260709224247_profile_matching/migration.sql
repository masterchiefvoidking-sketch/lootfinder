-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_UserProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL DEFAULT '',
    "profileType" TEXT NOT NULL DEFAULT 'PERSONAL',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "location" TEXT NOT NULL DEFAULT '',
    "businessType" TEXT NOT NULL DEFAULT '',
    "industry" TEXT NOT NULL DEFAULT '',
    "personalInterests" TEXT NOT NULL DEFAULT '[]',
    "businessInterests" TEXT NOT NULL DEFAULT '[]',
    "equipmentNeeds" TEXT NOT NULL DEFAULT '[]',
    "vehicleNeeds" TEXT NOT NULL DEFAULT '[]',
    "propertyGoals" TEXT NOT NULL DEFAULT '',
    "homeImprovementNeeds" TEXT NOT NULL DEFAULT '[]',
    "homePropertyGoals" TEXT NOT NULL DEFAULT '',
    "constructionInterests" TEXT NOT NULL DEFAULT '[]',
    "grantEligibilityTags" TEXT NOT NULL DEFAULT '[]',
    "incomeRange" TEXT,
    "creditComfort" TEXT NOT NULL DEFAULT 'MODERATE',
    "willingnessForms" TEXT NOT NULL DEFAULT 'MEDIUM',
    "maxPaperworkTolerance" TEXT NOT NULL DEFAULT 'MEDIUM',
    "maxContractTolerance" TEXT NOT NULL DEFAULT 'MEDIUM',
    "preferredCategories" TEXT NOT NULL DEFAULT '[]',
    "excludedCategories" TEXT NOT NULL DEFAULT '[]',
    "preferredEffortLevel" TEXT NOT NULL DEFAULT 'MEDIUM',
    "minimumEstimatedValue" REAL NOT NULL DEFAULT 0,
    "localRadiusMiles" INTEGER NOT NULL DEFAULT 50,
    "businessStage" TEXT NOT NULL DEFAULT 'STARTUP',
    "maxEffortLevel" TEXT NOT NULL DEFAULT 'MEDIUM',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_UserProfile" ("businessStage", "businessType", "constructionInterests", "createdAt", "creditComfort", "equipmentNeeds", "grantEligibilityTags", "homePropertyGoals", "id", "incomeRange", "industry", "location", "maxEffortLevel", "updatedAt", "vehicleNeeds", "willingnessForms") SELECT "businessStage", "businessType", "constructionInterests", "createdAt", "creditComfort", "equipmentNeeds", "grantEligibilityTags", "homePropertyGoals", "id", "incomeRange", "industry", "location", "maxEffortLevel", "updatedAt", "vehicleNeeds", "willingnessForms" FROM "UserProfile";
DROP TABLE "UserProfile";
ALTER TABLE "new_UserProfile" RENAME TO "UserProfile";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
