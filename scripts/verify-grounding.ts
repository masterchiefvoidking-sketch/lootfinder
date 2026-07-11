#!/usr/bin/env node
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

const grounding = readFileSync(join(ROOT, "src/lib/copilot/grounding/rules.ts"), "utf8");
const advisors = readFileSync(join(ROOT, "src/lib/copilot/advisors/index.ts"), "utf8");
const orchestrator = readFileSync(join(ROOT, "src/lib/copilot/reasoning/orchestrator.ts"), "utf8");

const requiredMarkers = [
  ["grounding", "createGrounding"],
  ["grounding", "missingDataMessage"],
  ["advisors", "createGrounding"],
  ["advisors", "standardDisclaimers"],
  ["orchestrator", "detectHallucinationRisk"],
  ["orchestrator", "sanitizeCopilotOutput"],
];

for (const [file, marker] of requiredMarkers) {
  const content = file === "grounding" ? grounding : file === "advisors" ? advisors : orchestrator;
  if (!content.includes(marker)) failures.push(`${file}: missing ${marker}`);
}

if (!advisors.includes("not recalculated") && !advisors.includes("financial truth")) {
  failures.push("financial advisor must cite financial truth and not recalculate");
}

if (!existsSync(join(ROOT, "docs/copilot/GROUNDING.md"))) failures.push("missing GROUNDING.md");

console.log(JSON.stringify({ failures, passed: failures.length === 0 }, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
