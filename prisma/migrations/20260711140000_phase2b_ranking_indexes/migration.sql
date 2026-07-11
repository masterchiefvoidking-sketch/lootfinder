-- Phase 2B: indexes for canonical ranking candidate queries
CREATE INDEX "Opportunity_userId_deadline_idx" ON "Opportunity"("userId", "deadline");
CREATE INDEX "Opportunity_userId_updatedAt_idx" ON "Opportunity"("userId", "updatedAt");
