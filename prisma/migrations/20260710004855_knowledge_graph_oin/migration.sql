-- CreateTable
CREATE TABLE "GraphNode" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nodeType" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "externalId" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "country" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "zipCode" TEXT NOT NULL DEFAULT '',
    "industry" TEXT NOT NULL DEFAULT '',
    "latitude" REAL,
    "longitude" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "GraphEdge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceNodeId" TEXT NOT NULL,
    "targetNodeId" TEXT NOT NULL,
    "edgeType" TEXT NOT NULL,
    "confidence" TEXT NOT NULL DEFAULT 'POSSIBLE',
    "isObserved" BOOLEAN NOT NULL DEFAULT false,
    "reason" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT '',
    "lastVerifiedAt" DATETIME,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "GraphEdge_sourceNodeId_fkey" FOREIGN KEY ("sourceNodeId") REFERENCES "GraphNode" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "GraphEdge_targetNodeId_fkey" FOREIGN KEY ("targetNodeId") REFERENCES "GraphNode" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RelationshipEvidence" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "edgeId" TEXT NOT NULL,
    "evidenceType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL DEFAULT '',
    "observedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RelationshipEvidence_edgeId_fkey" FOREIGN KEY ("edgeId") REFERENCES "GraphEdge" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OpportunityChain" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "goalType" TEXT NOT NULL DEFAULT '',
    "steps" TEXT NOT NULL DEFAULT '[]',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Dependency" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceNodeId" TEXT NOT NULL,
    "targetNodeId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "confidence" TEXT NOT NULL DEFAULT 'LIKELY',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "AlternativeOpportunity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opportunityId" TEXT NOT NULL,
    "alternativeOpportunityId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "confidence" TEXT NOT NULL DEFAULT 'POSSIBLE',
    "explanation" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AlternativeOpportunity_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AlternativeOpportunity_alternativeOpportunityId_fkey" FOREIGN KEY ("alternativeOpportunityId") REFERENCES "Opportunity" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IndustryMap" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "industry" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "opportunityCategories" TEXT NOT NULL DEFAULT '[]',
    "keywords" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "GoalTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "goalType" TEXT NOT NULL,
    "chainSlug" TEXT NOT NULL DEFAULT '',
    "steps" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "KnowledgeSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nodeCount" INTEGER NOT NULL DEFAULT 0,
    "edgeCount" INTEGER NOT NULL DEFAULT 0,
    "snapshotData" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "RelationshipHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "edgeId" TEXT NOT NULL,
    "previousConfidence" TEXT NOT NULL,
    "newConfidence" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "changedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RelationshipHistory_edgeId_fkey" FOREIGN KEY ("edgeId") REFERENCES "GraphEdge" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "GraphNode_nodeType_externalId_idx" ON "GraphNode"("nodeType", "externalId");

-- CreateIndex
CREATE INDEX "GraphNode_industry_idx" ON "GraphNode"("industry");

-- CreateIndex
CREATE INDEX "GraphNode_state_city_idx" ON "GraphNode"("state", "city");

-- CreateIndex
CREATE INDEX "GraphEdge_sourceNodeId_edgeType_idx" ON "GraphEdge"("sourceNodeId", "edgeType");

-- CreateIndex
CREATE INDEX "GraphEdge_targetNodeId_idx" ON "GraphEdge"("targetNodeId");

-- CreateIndex
CREATE INDEX "GraphEdge_confidence_idx" ON "GraphEdge"("confidence");

-- CreateIndex
CREATE UNIQUE INDEX "GraphEdge_sourceNodeId_targetNodeId_edgeType_key" ON "GraphEdge"("sourceNodeId", "targetNodeId", "edgeType");

-- CreateIndex
CREATE INDEX "RelationshipEvidence_edgeId_idx" ON "RelationshipEvidence"("edgeId");

-- CreateIndex
CREATE UNIQUE INDEX "OpportunityChain_slug_key" ON "OpportunityChain"("slug");

-- CreateIndex
CREATE INDEX "Dependency_sourceNodeId_sortOrder_idx" ON "Dependency"("sourceNodeId", "sortOrder");

-- CreateIndex
CREATE INDEX "AlternativeOpportunity_opportunityId_idx" ON "AlternativeOpportunity"("opportunityId");

-- CreateIndex
CREATE UNIQUE INDEX "AlternativeOpportunity_opportunityId_alternativeOpportunityId_key" ON "AlternativeOpportunity"("opportunityId", "alternativeOpportunityId");

-- CreateIndex
CREATE UNIQUE INDEX "IndustryMap_slug_key" ON "IndustryMap"("slug");

-- CreateIndex
CREATE INDEX "IndustryMap_industry_idx" ON "IndustryMap"("industry");

-- CreateIndex
CREATE UNIQUE INDEX "GoalTemplate_slug_key" ON "GoalTemplate"("slug");

-- CreateIndex
CREATE INDEX "RelationshipHistory_edgeId_changedAt_idx" ON "RelationshipHistory"("edgeId", "changedAt");
