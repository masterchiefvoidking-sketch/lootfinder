#!/usr/bin/env node
import { readFileSync, existsSync, readdirSync, statSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

const required = [
  "src/lib/copilot/index.ts",
  "src/lib/copilot/reasoning/orchestrator.ts",
  "src/lib/copilot/context/builder.ts",
  "src/lib/copilot/tools/registry.ts",
  "src/lib/copilot/commands/parser.ts",
  "src/lib/copilot/advisors/index.ts",
  "src/lib/copilot/grounding/rules.ts",
  "src/lib/copilot/safety/guards.ts",
  "src/lib/copilot/memory/session.ts",
  "src/app/copilot/actions.ts",
  "src/app/copilot/page.tsx",
  "src/components/copilot/copilot-panel.tsx",
  "docs/copilot/ARCHITECTURE.md",
  "docs/copilot/CAMPAIGN_REPORT.md",
];

for (const f of required) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing: ${f}`);
}

const orchestrator = readFileSync(join(ROOT, "src/lib/copilot/reasoning/orchestrator.ts"), "utf8");
const registry = readFileSync(join(ROOT, "src/lib/copilot/tools/registry.ts"), "utf8");
const actions = readFileSync(join(ROOT, "src/app/copilot/actions.ts"), "utf8");

if (!actions.includes("requireAuthContext")) failures.push("copilot actions must require auth");
if (!orchestrator.includes("buildCopilotContext")) failures.push("orchestrator must use context builder");
if (!registry.includes("assertOpportunityOwned")) failures.push("tools must enforce ownership");

function walkTs(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) out.push(...walkTs(p));
    else if (e.endsWith(".ts") && !e.endsWith(".test.ts")) out.push(p);
  }
  return out;
}

const forbiddenInCopilot = ["rankForUser", "calculateCanonicalRoi", "verifyOpportunity", "prisma.opportunity.create"];
for (const file of walkTs(join(ROOT, "src/lib/copilot"))) {
  const rel = file.replace(ROOT + "/", "");
  if (rel.includes("tools/registry")) continue;
  const content = readFileSync(file, "utf8");
  for (const term of ["rankForUser", "calculateCanonicalRoi"]) {
    if (content.includes(term)) failures.push(`${rel}: duplicate business logic (${term})`);
  }
}

console.log(JSON.stringify({ failures, passed: failures.length === 0, copilotVersion: "lootlord-v1" }, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
