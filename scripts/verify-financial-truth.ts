#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { FINANCIAL_TRUTH_VERSION } from "../src/lib/finance";

const ROOT = process.cwd();

const CONVERTED = [
  "src/lib/services/wealth.ts",
  "src/lib/services/ecc.ts",
  "src/lib/services/reports.ts",
  "src/lib/wealth/roi.ts",
  "src/lib/ecc/financial.ts",
];

const DEPRECATED_PATTERNS = [
  { pattern: /function calculateROI\(/, allowIn: ["src/lib/wealth/roi.ts"] },
  { pattern: /moneyWon\s*=\s*won\.reduce\(\(s,\s*o\)\s*=>\s*s\s*\+\s*o\.estimatedValue/ },
  { pattern: /totalReturn\s*=\s*data\.moneySaved\s*\+\s*data\.moneyEarned/, allowIn: ["src/lib/ecc/financial.ts"] },
];

const REQUIRED_IMPORT = /getFinancialSummary|aggregateFinancialValues|buildFinancialSnapshotFromSummary|summaryToLegacyRoiMetrics/;

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (e === "node_modules" || e === ".next" || e === "finance") continue;
      files.push(...walk(p));
    } else if (e.endsWith(".ts") && !e.endsWith(".test.ts")) files.push(p);
  }
  return files;
}

const deprecatedHits: string[] = [];
const missingCanonical: string[] = [];

for (const rel of CONVERTED) {
  const content = readFileSync(join(ROOT, rel), "utf8");
  if (!REQUIRED_IMPORT.test(content)) {
    missingCanonical.push(`${rel}: missing canonical finance usage`);
  }
  for (const { pattern, allowIn } of DEPRECATED_PATTERNS) {
    if (pattern.test(content) && !allowIn?.includes(rel)) {
      deprecatedHits.push(`${rel}: ${pattern}`);
    }
  }
}

const rogueRoi: string[] = [];
for (const file of walk(join(ROOT, "src/lib/services"))) {
  const rel = file.replace(ROOT + "/", "");
  if (CONVERTED.includes(rel)) continue;
  const content = readFileSync(file, "utf8");
  if (/calculateROI\(|computeROI\(|getFinancialImpact\(/.test(content)) {
    rogueRoi.push(rel);
  }
}

const report = {
  financialVersion: FINANCIAL_TRUTH_VERSION,
  convertedModules: CONVERTED.length,
  deprecatedPatternHits: deprecatedHits,
  missingCanonicalUsage: missingCanonical,
  rogueRoiInServices: rogueRoi,
};

console.log(JSON.stringify(report, null, 2));

if (deprecatedHits.length > 0 || missingCanonical.length > 0 || rogueRoi.length > 0) {
  process.exit(1);
}
