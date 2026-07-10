-- CreateTable
CREATE TABLE "VaultDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "projectId" TEXT,
    "title" TEXT NOT NULL,
    "docType" TEXT NOT NULL DEFAULT 'OTHER',
    "filePath" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT 'user_upload',
    "sensitivityLevel" TEXT NOT NULL DEFAULT 'INTERNAL',
    "verificationStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "expirationDate" DATETIME,
    "notes" TEXT NOT NULL DEFAULT '',
    "tags" TEXT NOT NULL DEFAULT '[]',
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "isEncryptedReady" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "VaultDocument_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "VaultDocument_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DocumentVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "filePath" TEXT NOT NULL DEFAULT '',
    "changeNotes" TEXT NOT NULL DEFAULT '',
    "createdBy" TEXT NOT NULL DEFAULT 'user',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DocumentVersion_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "VaultDocument" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DocumentTag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    CONSTRAINT "DocumentTag_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "VaultDocument" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VaultApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "opportunityId" TEXT,
    "projectId" TEXT,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "deadline" DATETIME,
    "submissionInstructions" TEXT NOT NULL DEFAULT '',
    "draftAnswers" TEXT NOT NULL DEFAULT '{}',
    "reviewNotes" TEXT NOT NULL DEFAULT '',
    "approvalStatus" TEXT NOT NULL DEFAULT 'pending',
    "userApproved" BOOLEAN NOT NULL DEFAULT false,
    "confirmationNumber" TEXT,
    "followUpDate" DATETIME,
    "submittedAt" DATETIME,
    "submittedBy" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "VaultApplication_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "VaultApplication_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ApplicationField" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "applicationId" TEXT NOT NULL,
    "fieldKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL DEFAULT '',
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "isComplete" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ApplicationField_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "VaultApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ApplicationDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "applicationId" TEXT NOT NULL,
    "documentId" TEXT,
    "requirementName" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "isAttached" BOOLEAN NOT NULL DEFAULT false,
    "suggestedDocId" TEXT,
    CONSTRAINT "ApplicationDocument_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "VaultApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ApplicationDocument_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "VaultDocument" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReusableAnswer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "category" TEXT NOT NULL DEFAULT 'CUSTOM',
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ReusableAnswer_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ApplicationChecklist" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "applicationId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ApplicationChecklist_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "VaultApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EvidenceLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "applicationId" TEXT NOT NULL,
    "documentId" TEXT,
    "eventType" TEXT NOT NULL,
    "submittedDate" DATETIME,
    "submittedBy" TEXT NOT NULL DEFAULT '',
    "confirmationNumber" TEXT NOT NULL DEFAULT '',
    "outcome" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EvidenceLog_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "VaultApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EvidenceLog_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "VaultDocument" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExportBundle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "applicationId" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "includesSensitive" BOOLEAN NOT NULL DEFAULT false,
    "userConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "filePath" TEXT NOT NULL DEFAULT '',
    "documentIds" TEXT NOT NULL DEFAULT '[]',
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExportBundle_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "VaultApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DocumentExpiration" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "notifiedAt" DATETIME,
    "isExpired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DocumentExpiration_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "VaultDocument" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "VaultDocument_profileId_docType_idx" ON "VaultDocument"("profileId", "docType");

-- CreateIndex
CREATE INDEX "VaultDocument_expirationDate_idx" ON "VaultDocument"("expirationDate");

-- CreateIndex
CREATE INDEX "VaultDocument_sensitivityLevel_idx" ON "VaultDocument"("sensitivityLevel");

-- CreateIndex
CREATE INDEX "DocumentVersion_documentId_idx" ON "DocumentVersion"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVersion_documentId_version_key" ON "DocumentVersion"("documentId", "version");

-- CreateIndex
CREATE INDEX "DocumentTag_tag_idx" ON "DocumentTag"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTag_documentId_tag_key" ON "DocumentTag"("documentId", "tag");

-- CreateIndex
CREATE INDEX "VaultApplication_profileId_status_idx" ON "VaultApplication"("profileId", "status");

-- CreateIndex
CREATE INDEX "VaultApplication_opportunityId_idx" ON "VaultApplication"("opportunityId");

-- CreateIndex
CREATE INDEX "ApplicationField_applicationId_idx" ON "ApplicationField"("applicationId");

-- CreateIndex
CREATE INDEX "ApplicationDocument_applicationId_idx" ON "ApplicationDocument"("applicationId");

-- CreateIndex
CREATE INDEX "ReusableAnswer_profileId_category_idx" ON "ReusableAnswer"("profileId", "category");

-- CreateIndex
CREATE INDEX "ApplicationChecklist_applicationId_idx" ON "ApplicationChecklist"("applicationId");

-- CreateIndex
CREATE INDEX "EvidenceLog_applicationId_createdAt_idx" ON "EvidenceLog"("applicationId", "createdAt");

-- CreateIndex
CREATE INDEX "ExportBundle_applicationId_idx" ON "ExportBundle"("applicationId");

-- CreateIndex
CREATE INDEX "DocumentExpiration_documentId_idx" ON "DocumentExpiration"("documentId");

-- CreateIndex
CREATE INDEX "DocumentExpiration_expiresAt_isExpired_idx" ON "DocumentExpiration"("expiresAt", "isExpired");
