-- Campaign 5: Business Wealth / Construction expansion

-- CreateTable
CREATE TABLE "OpportunityDomainTag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "subdomain" TEXT NOT NULL DEFAULT '',
    "evidenceNote" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OpportunityDomainTag_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BusinessVendor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "profileId" TEXT,
    "name" TEXT NOT NULL,
    "vendorType" TEXT NOT NULL DEFAULT 'OTHER',
    "trades" TEXT NOT NULL DEFAULT '[]',
    "website" TEXT NOT NULL DEFAULT '',
    "isPreferred" BOOLEAN NOT NULL DEFAULT false,
    "reliabilityEvidence" TEXT NOT NULL DEFAULT '',
    "promotionCadence" TEXT NOT NULL DEFAULT '',
    "avgSavingsEvidence" TEXT NOT NULL DEFAULT '',
    "warrantyInfo" TEXT NOT NULL DEFAULT '',
    "trainingPrograms" TEXT NOT NULL DEFAULT '[]',
    "certificationPrograms" TEXT NOT NULL DEFAULT '[]',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BusinessVendor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BusinessVendor_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VendorPromotion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "vendorId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "valueEstimate" REAL NOT NULL DEFAULT 0,
    "evidenceUrl" TEXT NOT NULL DEFAULT '',
    "expiresAt" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VendorPromotion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VendorPromotion_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "BusinessVendor" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityBundle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "profileId" TEXT,
    "projectId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "playbookSlug" TEXT NOT NULL DEFAULT '',
    "totalValueEstimate" REAL NOT NULL DEFAULT 0,
    "totalSavingsEstimate" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OpportunityBundle_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OpportunityBundle_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "OpportunityBundle_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityBundleItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bundleId" TEXT NOT NULL,
    "opportunityId" TEXT,
    "promotionId" TEXT,
    "role" TEXT NOT NULL DEFAULT 'OTHER',
    "label" TEXT NOT NULL DEFAULT '',
    "valueEstimate" REAL NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "OpportunityBundleItem_bundleId_fkey" FOREIGN KEY ("bundleId") REFERENCES "OpportunityBundle" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OpportunityBundleItem_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "OpportunityBundleItem_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "VendorPromotion" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BusinessPlaybook" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "trades" TEXT NOT NULL DEFAULT '[]',
    "recommendedDomains" TEXT NOT NULL DEFAULT '[]',
    "stepsJson" TEXT NOT NULL DEFAULT '[]',
    "estimatedSavings" REAL NOT NULL DEFAULT 0,
    "estimatedTimelineDays" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "FieldCapture" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "profileId" TEXT,
    "captureType" TEXT NOT NULL DEFAULT 'OTHER',
    "title" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "metadataJson" TEXT NOT NULL DEFAULT '{}',
    "opportunityId" TEXT,
    "projectId" TEXT,
    "syncedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FieldCapture_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FieldCapture_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BusinessCalendarEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "profileId" TEXT,
    "entryType" TEXT NOT NULL DEFAULT 'OTHER',
    "title" TEXT NOT NULL,
    "dueAt" DATETIME NOT NULL,
    "opportunityId" TEXT,
    "projectId" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BusinessCalendarEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BusinessCalendarEntry_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- AlterTable UserProfile contractor fields
ALTER TABLE "UserProfile" ADD COLUMN "trades" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "UserProfile" ADD COLUMN "licenses" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "UserProfile" ADD COLUMN "statesServed" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "UserProfile" ADD COLUMN "employeeCount" INTEGER;
ALTER TABLE "UserProfile" ADD COLUMN "naicsCodes" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "UserProfile" ADD COLUMN "certifications" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "UserProfile" ADD COLUMN "fleetSize" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "UserProfile" ADD COLUMN "preferredManufacturers" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "UserProfile" ADD COLUMN "preferredSuppliers" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "UserProfile" ADD COLUMN "targetProjectSizeMin" REAL;
ALTER TABLE "UserProfile" ADD COLUMN "targetProjectSizeMax" REAL;

-- CreateIndex
CREATE UNIQUE INDEX "OpportunityDomainTag_opportunityId_domain_subdomain_key" ON "OpportunityDomainTag"("opportunityId", "domain", "subdomain");
CREATE INDEX "OpportunityDomainTag_domain_idx" ON "OpportunityDomainTag"("domain");
CREATE INDEX "OpportunityDomainTag_opportunityId_idx" ON "OpportunityDomainTag"("opportunityId");
CREATE INDEX "BusinessVendor_userId_idx" ON "BusinessVendor"("userId");
CREATE INDEX "BusinessVendor_profileId_idx" ON "BusinessVendor"("profileId");
CREATE INDEX "BusinessVendor_userId_isPreferred_idx" ON "BusinessVendor"("userId", "isPreferred");
CREATE INDEX "VendorPromotion_userId_isActive_idx" ON "VendorPromotion"("userId", "isActive");
CREATE INDEX "VendorPromotion_vendorId_idx" ON "VendorPromotion"("vendorId");
CREATE INDEX "VendorPromotion_expiresAt_idx" ON "VendorPromotion"("expiresAt");
CREATE INDEX "OpportunityBundle_userId_idx" ON "OpportunityBundle"("userId");
CREATE INDEX "OpportunityBundle_projectId_idx" ON "OpportunityBundle"("projectId");
CREATE INDEX "OpportunityBundleItem_bundleId_idx" ON "OpportunityBundleItem"("bundleId");
CREATE UNIQUE INDEX "BusinessPlaybook_slug_key" ON "BusinessPlaybook"("slug");
CREATE INDEX "FieldCapture_userId_createdAt_idx" ON "FieldCapture"("userId", "createdAt");
CREATE INDEX "FieldCapture_captureType_idx" ON "FieldCapture"("captureType");
CREATE INDEX "BusinessCalendarEntry_userId_dueAt_idx" ON "BusinessCalendarEntry"("userId", "dueAt");
CREATE INDEX "BusinessCalendarEntry_entryType_idx" ON "BusinessCalendarEntry"("entryType");
