-- Campaign 3: scope IntelligenceGoal to owning user
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

DELETE FROM "IntelligenceGoal";

CREATE TABLE "new_IntelligenceGoal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "goalType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "targetValue" REAL,
    "currentValue" REAL NOT NULL DEFAULT 0,
    "period" TEXT NOT NULL DEFAULT 'monthly',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IntelligenceGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

DROP TABLE "IntelligenceGoal";
ALTER TABLE "new_IntelligenceGoal" RENAME TO "IntelligenceGoal";

CREATE INDEX "IntelligenceGoal_userId_idx" ON "IntelligenceGoal"("userId");
CREATE INDEX "IntelligenceGoal_userId_isActive_idx" ON "IntelligenceGoal"("userId", "isActive");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
