#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { validateContextWeights, RANKING_VERSION } from "../src/lib/ranking";

const ROOT = process.cwd();

const CONVERTED_MODULES = [
  "src/lib/services/discovery.ts",
  "src/lib/services/command-center.ts",
  "src/lib/services/ecc.ts",
  "src/lib/services/intelligence.ts",
  "src/lib/services/radar.ts",
  "src/lib/radar/prioritizer.ts",
  "src/lib/discovery/ranking.ts",
  "src/lib/discovery/feed.ts",
  "src/lib/ecc/priority.ts",
];

const DEPRECATED_PATTERNS: { pattern: RegExp; allowIn?: string[] }[] = [
  { pattern: /fetchAllOpportunities/ },
  { pattern: /await prisma\.priorityScore\.create/ },
  {
    pattern: /function calculatePriorityScore\(/,
    allowIn: ["src/lib/ecc/priority.ts"],
  },
];

const COMPETING_WEIGHT_PATTERNS = [
  /lootQuality:\s*0\.\d+.*profileMatch:\s*0\.\d+/,
];

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (e === "node_modules" || e === ".next") continue;
      files.push(...walk(p));
    } else if (e.endsWith(".ts") && !e.endsWith(".test.ts")) {
      files.push(p);
    }
  }
  return files;
}

const weightErrors = validateContextWeights();
const deprecatedHits: string[] = [];
const missingCanonical: string[] = [];
const competingWeights: string[] = [];
const fullTableHits: string[] = [];

for (const rel of CONVERTED_MODULES) {
  const path = join(ROOT, rel);
  let content: string;
  try {
    content = readFileSync(path, "utf8");
  } catch {
    missingCanonical.push(`${rel}: file not found`);
    continue;
  }

  if (
    !/rankForUser|getRankedOpportunitiesForUser|mergeRankingOntoItems|prioritizeAlert|rankOpportunity|computePriorityScore/.test(
      content,
    )
  ) {
    missingCanonical.push(`${rel}: does not reference canonical ranking API`);
  }

  for (const { pattern, allowIn } of DEPRECATED_PATTERNS) {
    if (pattern.test(content) && !allowIn?.includes(rel)) {
      deprecatedHits.push(`${rel}: ${pattern}`);
    }
  }

  if (
    /prisma\.opportunity\.findMany/.test(content) &&
    /where:\s*\{[^}]*userId/.test(content) &&
    !/take:/.test(content)
  ) {
    fullTableHits.push(rel);
  }
}

for (const file of walk(join(ROOT, "src/lib"))) {
  const rel = file.replace(ROOT + "/", "");
  if (rel.startsWith("src/lib/ranking/")) continue;
  const content = readFileSync(file, "utf8");
  for (const pattern of COMPETING_WEIGHT_PATTERNS) {
    if (pattern.test(content)) {
      competingWeights.push(rel);
    }
  }
}

const report = {
  rankingVersion: RANKING_VERSION,
  weightErrors,
  deprecatedPatternHits: deprecatedHits.length,
  deprecatedDetails: deprecatedHits,
  convertedModules: CONVERTED_MODULES.length,
  missingCanonicalUsage: missingCanonical,
  competingWeightConfigs: [...new Set(competingWeights)],
  fullTableFetchWarnings: fullTableHits,
};

console.log(JSON.stringify(report, null, 2));

if (
  weightErrors.length > 0 ||
  deprecatedHits.length > 0 ||
  missingCanonical.length > 0 ||
  competingWeights.length > 0
) {
  process.exit(1);
}
