#!/usr/bin/env node
import { existsSync, readFileSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

const required = [
  "src/lib/services/opportunity.ts",
  "src/lib/command-center",
  "src/lib/timeline/service.ts",
  "src/lib/timeline/catalog.ts",
  "docs/operations/WORKFLOW_COMPLETION_MATRIX.md",
];

for (const f of required) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing: ${f}`);
}

const catalog = readFileSync(join(ROOT, "src/lib/timeline/catalog.ts"), "utf8");
const pipelineSignals = [
  "legacy.opportunity.status_changed",
  "legacy.opportunity.application_submitted",
  "funding.award.received",
];
for (const sig of pipelineSignals) {
  if (!catalog.includes(sig)) failures.push(`timeline catalog missing workflow signal: ${sig}`);
}

const opportunity = readFileSync(join(ROOT, "src/lib/services/opportunity.ts"), "utf8");
if (!opportunity.includes("updateSavedLootStatus")) {
  failures.push("opportunity service must wire saved loot / pipeline");
}

console.log(JSON.stringify({ failures, passed: failures.length === 0, workflowVersion: "workflow-v1" }, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
