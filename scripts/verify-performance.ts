#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from "fs";
import { join } from "path";
import { PERF_LIMITS } from "../src/lib/performance/limits";

const ROOT = process.cwd();
const ALLOWED_UNBOUNDED = new Set([
  "src/lib/search/migrate.ts",
  "src/lib/services/radar.ts",
  "src/lib/services/wealth.ts",
  "src/lib/finance/query.ts",
  "src/lib/services/automation.ts",
  "src/lib/services/analyst.ts",
]);

const CRITICAL_FILES: Record<string, string[]> = {
  "src/lib/timeline/service.ts": ["clampLimit", "select:"],
  "src/lib/services/command-center.ts": ["aggregate", "PERF_LIMITS.pipeline.max"],
  "src/lib/services/reports.ts": ["groupBy", "activityEvent.count"],
  "src/lib/services/discovery.ts": ["createMany"],
  "src/lib/connectors/service.ts": ["clampLimit", "connectorInstallations.max"],
  "src/lib/search/saved-search-service.ts": ["savedSearches.max"],
};

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (e === "node_modules" || e === ".next" || e === "generated") continue;
      files.push(...walk(p));
    } else if (e.endsWith(".ts") && !e.endsWith(".test.ts")) files.push(p);
  }
  return files;
}

const violations: string[] = [];

for (const file of walk(join(ROOT, "src/lib"))) {
  const rel = file.replace(ROOT + "/", "");
  if (ALLOWED_UNBOUNDED.has(rel)) continue;
  const content = readFileSync(file, "utf8");
  if (!/findMany\(/.test(content)) continue;

  const parts = content.split(/prisma\.\w+\.findMany\(/);
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i]!.slice(0, 500);
    if (!/\btake\s*:/.test(chunk)) {
      violations.push(`${rel}: unbounded findMany #${i}`);
    }
  }
}

const criticalFailures: string[] = [];
for (const [file, markers] of Object.entries(CRITICAL_FILES)) {
  const path = join(ROOT, file);
  if (!existsSync(path)) {
    criticalFailures.push(`${file}: missing`);
    continue;
  }
  const content = readFileSync(path, "utf8");
  for (const marker of markers) {
    if (!content.includes(marker)) criticalFailures.push(`${file}: missing ${marker}`);
  }
}

const requiredFiles = [
  "src/lib/performance/limits.ts",
  "src/components/performance/virtual-list.tsx",
  "scripts/benchmark.ts",
];

const missing = requiredFiles.filter((f) => !existsSync(join(ROOT, f)));

const report = {
  perfVersion: PERF_LIMITS.version,
  criticalPathFailures: criticalFailures,
  unboundedQueryViolations: violations.length,
  unboundedSamples: violations.slice(0, 15),
  missingFiles: missing,
  legacyDebtModules: [...ALLOWED_UNBOUNDED],
  thresholds: {
    maxLegacyUnbounded: 100,
    criticalPathsMustPass: true,
  },
};

console.log(JSON.stringify(report, null, 2));

if (criticalFailures.length > 0 || missing.length > 0) {
  process.exit(1);
}

if (violations.length > 100) {
  process.exit(1);
}
