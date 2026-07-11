#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { SAVED_SEARCH_VERSION, FILTER_SCHEMA_VERSION } from "../src/lib/search";

const ROOT = process.cwd();

const ALLOWED_CANONICAL_WRITES = new Set([
  "src/lib/search/saved-search-service.ts",
  "src/lib/search/migrate.ts",
  "prisma/seed.ts",
]);

const ALLOWED_LEGACY_READS = new Set([
  "src/lib/search/migrate.ts",
  "src/lib/auth/ownership.ts",
  "src/lib/services/discovery.ts",
]);

const DEPRECATED_WRITE_PATTERNS = [
  { pattern: /opportunitySavedSearch\.create\b/, allowIn: ALLOWED_LEGACY_READS },
  { pattern: /opportunitySavedSearch\.createMany\b/, allowIn: ALLOWED_LEGACY_READS },
  { pattern: /opportunitySavedSearch\.update\b/, allowIn: ALLOWED_LEGACY_READS },
  { pattern: /savedOpportunityFilter\.create\b/, allowIn: new Set(["src/lib/search/migrate.ts"]) },
];

const REQUIRED_SERVICE = /createSavedSearch|listSavedSearches|executeSavedSearch/;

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

const deprecatedHits: string[] = [];
const duplicateWritable: string[] = [];
const missingVersion: string[] = [];

for (const file of walk(join(ROOT, "src"))) {
  const rel = file.replace(ROOT + "/", "");
  const content = readFileSync(file, "utf8");

  if (/canonicalSavedSearch\.(create|update|delete)\b/.test(content) && !ALLOWED_CANONICAL_WRITES.has(rel)) {
    duplicateWritable.push(`${rel}: direct canonicalSavedSearch mutation outside service`);
  }

  for (const { pattern, allowIn } of DEPRECATED_WRITE_PATTERNS) {
    if (pattern.test(content) && !allowIn.has(rel)) {
      deprecatedHits.push(`${rel}: ${pattern}`);
    }
  }
}

const servicePath = join(ROOT, "src/lib/search/saved-search-service.ts");
const serviceContent = readFileSync(servicePath, "utf8");
if (!REQUIRED_SERVICE.test(serviceContent)) {
  missingVersion.push("saved-search-service.ts: missing required API methods");
}
if (!serviceContent.includes("filterSchemaVersion")) {
  missingVersion.push("saved-search-service.ts: missing filterSchemaVersion on create");
}
if (!serviceContent.includes("assertCanonicalSavedSearchOwned")) {
  missingVersion.push("saved-search-service.ts: missing ownership enforcement");
}

const schemaContent = readFileSync(join(ROOT, "prisma/schema.prisma"), "utf8");
if (!schemaContent.includes("model CanonicalSavedSearch")) {
  missingVersion.push("schema: missing CanonicalSavedSearch model");
}
if (!schemaContent.includes("model SearchExecution")) {
  missingVersion.push("schema: missing SearchExecution model");
}

const report = {
  savedSearchVersion: SAVED_SEARCH_VERSION,
  filterSchemaVersion: FILTER_SCHEMA_VERSION,
  deprecatedLegacyWrites: deprecatedHits,
  duplicateWritablePaths: duplicateWritable,
  schemaViolations: missingVersion,
};

console.log(JSON.stringify(report, null, 2));

if (deprecatedHits.length > 0 || duplicateWritable.length > 0 || missingVersion.length > 0) {
  process.exit(1);
}
