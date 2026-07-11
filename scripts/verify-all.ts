#!/usr/bin/env node
/**
 * Chains all verify:* scripts. Exits non-zero if any fail.
 */
import { spawnSync } from "child_process";

const VERIFY_SCRIPTS = [
  "verify:notifications",
  "verify:ranking",
  "verify:financial-truth",
  "verify:verification-truth",
  "verify:saved-searches",
  "verify:connectors",
  "verify:timeline",
  "verify:accessibility",
  "verify:ux",
  "verify:performance",
  "verify:security",
  "verify:ownership",
  "verify:headers",
  "verify:dependencies",
  "verify:copilot",
  "verify:grounding",
  "verify:business",
  "verify:mobile",
  "verify:offline",
  "verify:sync",
  "verify:workflow",
  "verify:documentation",
  "verify:operations",
] as const;

const results: { script: string; passed: boolean; output?: string }[] = [];

for (const script of VERIFY_SCRIPTS) {
  const r = spawnSync("npm", ["run", script], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    cwd: process.cwd(),
  });
  const passed = r.status === 0;
  results.push({
    script,
    passed,
    output: passed ? undefined : (r.stderr || r.stdout || "").slice(-500),
  });
  if (!passed) {
    console.error(`FAILED: ${script}`);
  }
}

const failures = results.filter((r) => !r.passed);
const summary = {
  passed: failures.length === 0,
  total: VERIFY_SCRIPTS.length,
  failed: failures.length,
  failures: failures.map((f) => f.script),
};

console.log(JSON.stringify(summary, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
