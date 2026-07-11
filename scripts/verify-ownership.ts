#!/usr/bin/env node
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

function read(rel: string) {
  return readFileSync(join(ROOT, rel), "utf8");
}

const schema = read("prisma/schema.prisma");
const ownership = read("src/lib/auth/ownership.ts");
const intelligence = read("src/lib/services/intelligence.ts");
const actions = read("src/app/actions.ts");

const ownedModels = [
  "Opportunity",
  "Project",
  "Connector",
  "Notification",
  "ImportDraft",
  "CanonicalSavedSearch",
  "ActivityEvent",
  "IntelligenceGoal",
];

for (const model of ownedModels) {
  if (!schema.includes(`model ${model}`)) {
    failures.push(`schema: missing model ${model}`);
  }
}

if (!schema.includes("IntelligenceGoal") || !schema.match(/model IntelligenceGoal[\s\S]*userId\s+String/)) {
  failures.push("IntelligenceGoal must include userId");
}

const requiredAsserts = [
  "assertOpportunityOwned",
  "assertGoalOwned",
  "assertConnectorOwned",
  "assertNotificationOwned",
  "assertVaultDocumentOwned",
];

for (const fn of requiredAsserts) {
  if (!ownership.includes(`export async function ${fn}`)) {
    failures.push(`ownership: missing ${fn}`);
  }
}

if (!intelligence.includes("opportunityIdScope")) {
  failures.push("intelligence: learning context must scope by user opportunities");
}

if (!actions.includes("assertGoalOwned")) {
  failures.push("actions: deleteGoalAction must call assertGoalOwned");
}

if (!actions.includes("resetLearning(ctx.userId)")) {
  failures.push("actions: resetLearningAction must pass userId");
}

const integrationTests = [
  "src/lib/security/security.test.ts",
  "src/lib/security/intelligence.test.ts",
];

for (const t of integrationTests) {
  if (!existsSync(join(ROOT, t))) failures.push(`missing test: ${t}`);
}

const report = {
  failures,
  ownedModelsChecked: ownedModels.length,
  passed: failures.length === 0,
};

console.log(JSON.stringify(report, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
