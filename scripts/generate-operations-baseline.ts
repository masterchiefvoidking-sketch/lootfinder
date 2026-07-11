#!/usr/bin/env node
/**
 * Captures technical baseline for Campaign 7 start. Run: npm run baseline:operations
 */
import { spawnSync } from "child_process";
import { writeFileSync } from "fs";
import { join } from "path";

function run(cmd: string, args: string[]): string {
  const r = spawnSync(cmd, args, { encoding: "utf8", cwd: process.cwd() });
  return (r.stdout || "") + (r.stderr || "");
}

const testOut = run("npm", ["run", "test"]);
const testMatch = testOut.match(/Tests\s+(\d+) passed/);
const unitTests = testMatch ? parseInt(testMatch[1], 10) : null;

const intOut = run("npm", ["run", "test:integration"]);
const intMatch = intOut.match(/Tests\s+(\d+) passed/);
const integrationTests = intMatch ? parseInt(intMatch[1], 10) : null;

const verifyOut = run("npm", ["run", "verify:all"]);
const verifyPassed = !verifyOut.includes('"passed": false') && verifyOut.includes('"passed": true');

const date = new Date().toISOString().slice(0, 10);
const sha = run("git", ["rev-parse", "HEAD"]).trim().slice(0, 7);

const content = `# Baseline Snapshot — Campaign 7 Start

**Captured:** ${date}  
**Commit:** \`${sha}\`  
**Purpose:** Technical baseline before 30–90 day operational pilot. **Not** operational success metrics.

---

## Automated validation (technical)

| Check | Baseline |
|-------|----------|
| Unit tests | ${unitTests ?? "run npm run test"} passed |
| Integration tests | ${integrationTests ?? "run npm run test:integration"} passed |
| verify:all | ${verifyPassed ? "PASS" : "RUN MANUALLY"} |

Re-capture after any bug fix during pilot.

---

## Operational metrics (populate during pilot)

| Metric | Baseline (pre-pilot) | Week 4 | Week 8 | Final |
|--------|---------------------|--------|--------|-------|
| Dollars saved | — | | | |
| Dollars earned | — | | | |
| Grants awarded | 0 | | | |
| Rebates claimed | 0 | | | |
| False positives | — | | | |
| AI helpful rate | — | | | |
| Workflow award rate | — | | | |
| Friction events (sev ≥3) | 0 | | | |
| Sync failures | 0 | | | |

---

## Seed data note

Development database seed data is for **technical verification only**. Operational KPIs must come from real work during the pilot per \`PILOT_PROTOCOL.md\`.

---

## Commands to refresh technical baseline

\`\`\`bash
npm run baseline:operations
npm run validate:campaign-7
\`\`\`
`;

writeFileSync(join(process.cwd(), "docs/operations/BASELINE_SNAPSHOT.md"), content);
console.log("Wrote docs/operations/BASELINE_SNAPSHOT.md");
console.log(JSON.stringify({ unitTests, integrationTests, verifyPassed, date, sha }, null, 2));
