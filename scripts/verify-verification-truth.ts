#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { VERIFICATION_TRUTH_VERSION } from "../src/lib/verification";

const ROOT = process.cwd();

const CONVERTED = [
  "src/lib/services/vee.ts",
  "src/lib/services/analyst.ts",
  "src/lib/ranking/query.ts",
];

const DEPRECATED_PATTERNS = [
  { pattern: /opp\.analyses\[0\]\?\.confidenceScore/, allowIn: [] },
  { pattern: /function calculateSourceConfidence\(/, allowIn: ["src/lib/vee/confidence.ts", "src/lib/verification/confidence.ts"] },
  { pattern: /function opportunityConfidence\(/, allowIn: ["src/lib/vee/confidence.ts"] },
];

const REQUIRED_IMPORT = /getVerificationSummary|getVerificationTrustBatch|buildVerificationSummary|@\/lib\/verification/;

const ROGUE_CONFIDENCE = [
  /analyses\[0\]\?\.confidenceScore/,
  /calculateConfidence\(.*verification/i,
];

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (e === "node_modules" || e === ".next" || e === "verification") continue;
      files.push(...walk(p));
    } else if (e.endsWith(".ts") && !e.endsWith(".test.ts")) files.push(p);
  }
  return files;
}

const deprecatedHits: string[] = [];
const missingCanonical: string[] = [];
const rogueRanking: string[] = [];

for (const rel of CONVERTED) {
  const content = readFileSync(join(ROOT, rel), "utf8");
  if (!REQUIRED_IMPORT.test(content)) {
    missingCanonical.push(`${rel}: missing canonical verification usage`);
  }
  for (const { pattern, allowIn } of DEPRECATED_PATTERNS) {
    if (pattern.test(content) && !allowIn?.includes(rel)) {
      deprecatedHits.push(`${rel}: ${pattern}`);
    }
  }
}

const rankingContent = readFileSync(join(ROOT, "src/lib/ranking/query.ts"), "utf8");
for (const p of ROGUE_CONFIDENCE) {
  if (p.test(rankingContent)) rogueRanking.push(`ranking/query.ts: ${p}`);
}

const report = {
  verificationVersion: VERIFICATION_TRUTH_VERSION,
  convertedModules: CONVERTED.length,
  deprecatedPatternHits: deprecatedHits,
  missingCanonicalUsage: missingCanonical,
  rogueRankingConfidence: rogueRanking,
};

console.log(JSON.stringify(report, null, 2));

if (deprecatedHits.length > 0 || missingCanonical.length > 0 || rogueRanking.length > 0) {
  process.exit(1);
}
