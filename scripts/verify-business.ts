#!/usr/bin/env node
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { BUSINESS_DOMAINS } from "../src/lib/business/domains";
import { DEFAULT_PLAYBOOKS } from "../src/lib/business/playbooks";
import { validateContextWeights } from "../src/lib/ranking/config";

const ROOT = process.cwd();
const failures: string[] = [];

const required = [
  "src/lib/business/index.ts",
  "src/lib/business/domains.ts",
  "src/lib/business/scoring.ts",
  "src/lib/business/vendors.ts",
  "src/lib/business/bundles.ts",
  "src/lib/business/playbooks.ts",
  "src/lib/business/calendar.ts",
  "src/lib/business/field-capture.ts",
  "src/lib/business/dashboard.ts",
  "src/app/business/page.tsx",
  "src/app/business/actions.ts",
  "src/components/business/business-dashboard.tsx",
  "docs/construction/ARCHITECTURE.md",
  "docs/construction/OPPORTUNITY_DOMAINS.md",
  "docs/construction/VENDOR_MODEL.md",
  "docs/construction/CONTRACTOR_PROFILE.md",
  "docs/construction/PLAYBOOKS.md",
  "docs/construction/BUSINESS_DASHBOARDS.md",
  "docs/construction/CAMPAIGN_REPORT.md",
];

for (const f of required) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing: ${f}`);
}

if (Object.keys(BUSINESS_DOMAINS).length !== 13) {
  failures.push(`expected 13 business domains, got ${Object.keys(BUSINESS_DOMAINS).length}`);
}

for (const pb of DEFAULT_PLAYBOOKS) {
  for (const d of pb.recommendedDomains) {
    if (!(d in BUSINESS_DOMAINS)) failures.push(`playbook ${pb.slug}: invalid domain ${d}`);
  }
}

const weightErrors = validateContextWeights();
failures.push(...weightErrors);

const schema = readFileSync(join(ROOT, "prisma/schema.prisma"), "utf8");
for (const model of ["BusinessVendor", "OpportunityBundle", "FieldCapture", "BusinessCalendarEntry", "BusinessPlaybook"]) {
  if (!schema.includes(`model ${model}`)) failures.push(`schema missing model ${model}`);
}

const orchestrator = readFileSync(join(ROOT, "src/lib/copilot/reasoning/orchestrator.ts"), "utf8");
if (!orchestrator.includes("business_wealth_advisor")) {
  failures.push("copilot orchestrator must handle business_wealth_advisor");
}

const parser = readFileSync(join(ROOT, "src/lib/copilot/commands/parser.ts"), "utf8");
if (!parser.includes("business_wealth_advisor")) {
  failures.push("copilot parser must detect business wealth intents");
}

console.log(
  JSON.stringify(
    { failures, passed: failures.length === 0, businessVersion: "business-wealth-v1" },
    null,
    2,
  ),
);
process.exit(failures.length > 0 ? 1 : 0);
