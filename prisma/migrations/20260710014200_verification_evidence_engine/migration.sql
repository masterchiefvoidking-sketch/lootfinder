-- CreateTable
CREATE TABLE "OpportunityVerification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "badgeStatus" TEXT NOT NULL DEFAULT 'VERIFICATION_PENDING',
    "confidenceScore" INTEGER NOT NULL DEFAULT 0,
    "lastVerifiedAt" DATETIME,
    "verificationMethod" TEXT NOT NULL DEFAULT '',
    "dataFreshness" TEXT NOT NULL DEFAULT 'unknown',
    "knownLimitations" TEXT NOT NULL DEFAULT '',
    "verificationNotes" TEXT NOT NULL DEFAULT '',
    "healthScore" INTEGER NOT NULL DEFAULT 0,
    "completenessScore" INTEGER NOT NULL DEFAULT 0,
    "freshnessScore" INTEGER NOT NULL DEFAULT 0,
    "missingFields" TEXT NOT NULL DEFAULT '[]',
    "openQuestions" TEXT NOT NULL DEFAULT '[]',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OpportunityVerification_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EvidenceRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "sourceId" TEXT,
    "title" TEXT NOT NULL,
    "claimType" TEXT NOT NULL DEFAULT 'THIRD_PARTY',
    "field" TEXT NOT NULL DEFAULT '',
    "value" TEXT NOT NULL DEFAULT '',
    "sourceUrl" TEXT,
    "sourceName" TEXT NOT NULL DEFAULT '',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "confidence" INTEGER NOT NULL DEFAULT 50,
    "capturedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "EvidenceRecord_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VerificationEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "previousValue" TEXT NOT NULL DEFAULT '',
    "newValue" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VerificationEvent_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceConfidence" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "overallScore" INTEGER NOT NULL DEFAULT 50,
    "officialStatus" INTEGER NOT NULL DEFAULT 0,
    "historicalReliability" INTEGER NOT NULL DEFAULT 50,
    "updateFrequency" INTEGER NOT NULL DEFAULT 50,
    "completeness" INTEGER NOT NULL DEFAULT 50,
    "transparency" INTEGER NOT NULL DEFAULT 50,
    "brokenLinkRate" INTEGER NOT NULL DEFAULT 0,
    "explanation" TEXT NOT NULL DEFAULT '',
    "computedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SourceConfidence_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConflictRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "sourceAName" TEXT NOT NULL DEFAULT '',
    "sourceAValue" TEXT NOT NULL DEFAULT '',
    "sourceBName" TEXT NOT NULL DEFAULT '',
    "sourceBValue" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'CONFLICT_DETECTED',
    "recommendation" TEXT NOT NULL DEFAULT 'Verify before applying.',
    "isResolved" BOOLEAN NOT NULL DEFAULT false,
    "detectedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConflictRecord_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FreshnessSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "dateDiscovered" DATETIME NOT NULL,
    "lastReviewed" DATETIME,
    "lastVerified" DATETIME,
    "lastModified" DATETIME,
    "expectedUpdateFreq" TEXT NOT NULL DEFAULT 'unknown',
    "stalenessScore" INTEGER NOT NULL DEFAULT 0,
    "isStale" BOOLEAN NOT NULL DEFAULT false,
    "capturedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FreshnessSnapshot_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EvidenceAttachment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "attachmentType" TEXT NOT NULL DEFAULT 'SUPPORTING_DOCUMENT',
    "filePath" TEXT NOT NULL DEFAULT '',
    "sourceUrl" TEXT,
    "sourceName" TEXT NOT NULL DEFAULT '',
    "sourceDate" DATETIME,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EvidenceAttachment_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VerificationHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "badgeStatus" TEXT NOT NULL,
    "confidenceScore" INTEGER NOT NULL DEFAULT 0,
    "changeReason" TEXT NOT NULL DEFAULT '',
    "recordedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VerificationHistory_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VerificationFeedback" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "feedbackType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "description" TEXT NOT NULL DEFAULT '',
    "submittedUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" DATETIME,
    CONSTRAINT "VerificationFeedback_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "OpportunityVerification_opportunityId_key" ON "OpportunityVerification"("opportunityId");

-- CreateIndex
CREATE INDEX "OpportunityVerification_badgeStatus_idx" ON "OpportunityVerification"("badgeStatus");

-- CreateIndex
CREATE INDEX "OpportunityVerification_confidenceScore_idx" ON "OpportunityVerification"("confidenceScore");

-- CreateIndex
CREATE INDEX "EvidenceRecord_opportunityId_isPrimary_idx" ON "EvidenceRecord"("opportunityId", "isPrimary");

-- CreateIndex
CREATE INDEX "EvidenceRecord_claimType_idx" ON "EvidenceRecord"("claimType");

-- CreateIndex
CREATE INDEX "VerificationEvent_opportunityId_createdAt_idx" ON "VerificationEvent"("opportunityId", "createdAt");

-- CreateIndex
CREATE INDEX "VerificationEvent_eventType_idx" ON "VerificationEvent"("eventType");

-- CreateIndex
CREATE INDEX "SourceConfidence_sourceId_computedAt_idx" ON "SourceConfidence"("sourceId", "computedAt");

-- CreateIndex
CREATE INDEX "ConflictRecord_opportunityId_isResolved_idx" ON "ConflictRecord"("opportunityId", "isResolved");

-- CreateIndex
CREATE INDEX "FreshnessSnapshot_opportunityId_capturedAt_idx" ON "FreshnessSnapshot"("opportunityId", "capturedAt");

-- CreateIndex
CREATE INDEX "EvidenceAttachment_opportunityId_idx" ON "EvidenceAttachment"("opportunityId");

-- CreateIndex
CREATE INDEX "VerificationHistory_opportunityId_recordedAt_idx" ON "VerificationHistory"("opportunityId", "recordedAt");

-- CreateIndex
CREATE INDEX "VerificationFeedback_opportunityId_status_idx" ON "VerificationFeedback"("opportunityId", "status");

-- CreateIndex
CREATE INDEX "VerificationFeedback_status_idx" ON "VerificationFeedback"("status");
