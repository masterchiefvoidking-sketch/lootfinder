-- CreateTable
CREATE TABLE "ExecutiveDashboard" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "name" TEXT NOT NULL DEFAULT 'Default',
    "isDefault" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ExecutiveDashboard_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExecutiveWidget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dashboardId" TEXT NOT NULL,
    "widgetType" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "columnSpan" INTEGER NOT NULL DEFAULT 1,
    "rowSpan" INTEGER NOT NULL DEFAULT 1,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "config" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ExecutiveWidget_dashboardId_fkey" FOREIGN KEY ("dashboardId") REFERENCES "ExecutiveDashboard" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DashboardLayout" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "layout" TEXT NOT NULL DEFAULT '[]',
    "theme" TEXT NOT NULL DEFAULT 'default',
    "quickActions" TEXT NOT NULL DEFAULT '[]',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DashboardLayout_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExecutiveBrief" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "briefType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '{}',
    "summary" TEXT NOT NULL DEFAULT '',
    "estimatedValue" REAL NOT NULL DEFAULT 0,
    "estimatedMinutes" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ExecutiveNotification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT '',
    "relatedType" TEXT NOT NULL DEFAULT '',
    "relatedId" TEXT NOT NULL DEFAULT '',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isDismissed" BOOLEAN NOT NULL DEFAULT false,
    "snoozedUntil" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExecutiveNotification_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExecutiveReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "reportType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '{}',
    "format" TEXT NOT NULL DEFAULT 'JSON',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PriorityScore" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "totalScore" INTEGER NOT NULL DEFAULT 0,
    "factors" TEXT NOT NULL DEFAULT '{}',
    "explanation" TEXT NOT NULL DEFAULT '',
    "computedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PriorityScore_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DecisionQueue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "actionType" TEXT NOT NULL,
    "relatedType" TEXT NOT NULL DEFAULT '',
    "relatedId" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "priority" TEXT NOT NULL DEFAULT 'HIGH',
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SystemHealth" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'global',
    "status" TEXT NOT NULL DEFAULT 'healthy',
    "opportunityCount" INTEGER NOT NULL DEFAULT 0,
    "projectCount" INTEGER NOT NULL DEFAULT 0,
    "automationCount" INTEGER NOT NULL DEFAULT 0,
    "connectorStatus" TEXT NOT NULL DEFAULT '{}',
    "lastIndexedAt" DATETIME,
    "metrics" TEXT NOT NULL DEFAULT '{}',
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ExecutiveMetric" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "metricKey" TEXT NOT NULL,
    "value" REAL NOT NULL DEFAULT 0,
    "confirmed" REAL NOT NULL DEFAULT 0,
    "estimated" REAL NOT NULL DEFAULT 0,
    "period" TEXT NOT NULL DEFAULT 'all',
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "recordedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "ExecutiveDashboard_profileId_isDefault_idx" ON "ExecutiveDashboard"("profileId", "isDefault");

-- CreateIndex
CREATE INDEX "ExecutiveWidget_dashboardId_sortOrder_idx" ON "ExecutiveWidget"("dashboardId", "sortOrder");

-- CreateIndex
CREATE INDEX "ExecutiveBrief_profileId_briefType_createdAt_idx" ON "ExecutiveBrief"("profileId", "briefType", "createdAt");

-- CreateIndex
CREATE INDEX "ExecutiveNotification_profileId_isRead_priority_idx" ON "ExecutiveNotification"("profileId", "isRead", "priority");

-- CreateIndex
CREATE INDEX "ExecutiveReport_profileId_reportType_createdAt_idx" ON "ExecutiveReport"("profileId", "reportType", "createdAt");

-- CreateIndex
CREATE INDEX "PriorityScore_opportunityId_computedAt_idx" ON "PriorityScore"("opportunityId", "computedAt");

-- CreateIndex
CREATE INDEX "PriorityScore_totalScore_idx" ON "PriorityScore"("totalScore");

-- CreateIndex
CREATE INDEX "DecisionQueue_profileId_status_idx" ON "DecisionQueue"("profileId", "status");

-- CreateIndex
CREATE INDEX "ExecutiveMetric_metricKey_period_recordedAt_idx" ON "ExecutiveMetric"("metricKey", "period", "recordedAt");
