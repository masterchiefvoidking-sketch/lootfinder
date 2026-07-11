#!/usr/bin/env node
import { existsSync, readFileSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

const requiredDocs = [
  "docs/operations/MISSION.md",
  "docs/operations/KPI_CATALOG.md",
  "docs/operations/PILOT_PROTOCOL.md",
  "docs/operations/DATA_COLLECTION.md",
  "docs/operations/FALSE_POSITIVE_POLICY.md",
  "docs/operations/FRICTION_RUBRIC.md",
  "docs/operations/WORKFLOW_COMPLETION_MATRIX.md",
  "docs/operations/WEEKLY_REVIEW_TEMPLATE.md",
  "docs/operations/BUG_TRIAGE_TEMPLATE.md",
  "docs/operations/RELEASE_READINESS_CHECKLIST.md",
  "docs/operations/PRODUCTION_DEPLOYMENT.md",
  "docs/operations/ROLLBACK_PLAN.md",
  "docs/operations/ARCHITECTURE.md",
  "docs/operations/BASELINE_SNAPSHOT.md",
  "docs/operations/V1_RELEASE_AUDIT.md",
  "docs/operations/CAMPAIGN_REPORT.md",
];

for (const f of requiredDocs) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing doc: ${f}`);
}

const kpi = readFileSync(join(ROOT, "docs/operations/KPI_CATALOG.md"), "utf8");
const kpiRefs = [
  "OpportunityOutcome",
  "RecommendationFeedback",
  "InteractionEvent",
  "calculateSuccessMetrics",
  "FieldCapture",
];
for (const ref of kpiRefs) {
  if (!kpi.includes(ref)) failures.push(`KPI_CATALOG missing reference: ${ref}`);
}

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
  scripts: Record<string, string>;
};
const requiredScripts = ["verify:all", "verify:operations", "verify:release-readiness", "validate:campaign-7"];
for (const s of requiredScripts) {
  if (!pkg.scripts[s]) failures.push(`package.json missing script: ${s}`);
}

const intelligence = existsSync(join(ROOT, "src/lib/intelligence/metrics.ts"));
if (!intelligence) failures.push("missing src/lib/intelligence/metrics.ts");

const reports = existsSync(join(ROOT, "src/app/reports/page.tsx"));
if (!reports) failures.push("missing /reports page");

console.log(
  JSON.stringify(
    {
      failures,
      passed: failures.length === 0,
      operationsVersion: "operations-v1",
    },
    null,
    2
  )
);
process.exit(failures.length > 0 ? 1 : 0);
