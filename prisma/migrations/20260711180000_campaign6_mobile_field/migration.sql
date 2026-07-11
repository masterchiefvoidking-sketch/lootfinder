-- Campaign 6: Mobile field sync extensions

-- AlterTable FieldCapture
ALTER TABLE "FieldCapture" ADD COLUMN "ocrText" TEXT NOT NULL DEFAULT '';
ALTER TABLE "FieldCapture" ADD COLUMN "clientMutationId" TEXT;
ALTER TABLE "FieldCapture" ADD COLUMN "syncStatus" TEXT NOT NULL DEFAULT 'SYNCED';
ALTER TABLE "FieldCapture" ADD COLUMN "localVersion" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "FieldCapture" ADD COLUMN "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX "FieldCapture_clientMutationId_key" ON "FieldCapture"("clientMutationId");
CREATE INDEX "FieldCapture_userId_syncStatus_idx" ON "FieldCapture"("userId", "syncStatus");

-- CreateTable FieldSyncConflict
CREATE TABLE "FieldSyncConflict" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "clientMutationId" TEXT NOT NULL,
    "fieldCaptureId" TEXT,
    "localPayload" TEXT NOT NULL DEFAULT '{}',
    "serverPayload" TEXT NOT NULL DEFAULT '{}',
    "resolution" TEXT NOT NULL DEFAULT 'PENDING',
    "resolvedPayload" TEXT NOT NULL DEFAULT '{}',
    "explanation" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" DATETIME,
    CONSTRAINT "FieldSyncConflict_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FieldSyncConflict_fieldCaptureId_fkey" FOREIGN KEY ("fieldCaptureId") REFERENCES "FieldCapture" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "FieldSyncConflict_userId_resolution_idx" ON "FieldSyncConflict"("userId", "resolution");
CREATE INDEX "FieldSyncConflict_clientMutationId_idx" ON "FieldSyncConflict"("clientMutationId");
