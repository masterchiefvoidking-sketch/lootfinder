#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import {
  EVENT_CATALOG,
  assertEventTypeRegistered,
  listEventTypes,
} from "../src/lib/timeline/catalog";
import { ACTIVITY_EVENT_SCHEMA_VERSION, TIMELINE_PLATFORM_VERSION } from "../src/lib/timeline/version";

const ROOT = process.cwd();

const ALLOWED_ACTIVITY_WRITES = new Set([
  "src/lib/timeline/bus.ts",
  "prisma/seed.ts",
]);

const ALLOWED_LEGACY_TIMELINE_WRITES = new Set([
  "src/lib/timeline/bus.ts",
]);

const REQUIRED_INDEXES = [
  "@@index([userId, createdAt])",
  "@@index([userId, category, createdAt])",
  "@@index([correlationId, createdAt])",
  "@@index([threadId, createdAt])",
  "@@index([eventType, createdAt])",
  "@@index([sourceType, sourceId])",
];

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

const directActivityWrites: string[] = [];
const directLegacyTimelineWrites: string[] = [];
const duplicatePublishers: string[] = [];

for (const file of walk(join(ROOT, "src"))) {
  const rel = file.replace(ROOT + "/", "");
  const content = readFileSync(file, "utf8");

  if (/prisma\.activityEvent\.create\b/.test(content) && !ALLOWED_ACTIVITY_WRITES.has(rel)) {
    directActivityWrites.push(`${rel}: direct prisma.activityEvent.create`);
  }

  if (/prisma\.timelineEvent\.create\b/.test(content) && !ALLOWED_LEGACY_TIMELINE_WRITES.has(rel)) {
    directLegacyTimelineWrites.push(`${rel}: direct prisma.timelineEvent.create`);
  }

  if (
    /export\s+(async\s+)?function\s+publishTimelineEvent\b/.test(content) &&
    rel !== "src/lib/timeline/bus.ts"
  ) {
    duplicatePublishers.push(`${rel}: duplicate publishTimelineEvent export`);
  }
}

const schemaContent = readFileSync(join(ROOT, "prisma/schema.prisma"), "utf8");
const missingIndexes = REQUIRED_INDEXES.filter((idx) => !schemaContent.includes(idx));

const ownershipContent = readFileSync(join(ROOT, "src/lib/auth/ownership.ts"), "utf8");
const ownershipMissing = !ownershipContent.includes("assertActivityEventOwned");

const busContent = readFileSync(join(ROOT, "src/lib/timeline/bus.ts"), "utf8");
const busMissing = !busContent.includes("publishTimelineEvent");

const catalogTypes = new Set(EVENT_CATALOG.map((e) => e.type));
const duplicateTypes: string[] = [];
const seen = new Set<string>();
for (const e of EVENT_CATALOG) {
  if (seen.has(e.type)) duplicateTypes.push(e.type);
  seen.add(e.type);
}

const unknownSamples: string[] = [];
for (const sample of ["discovery.opportunity.created", "connector.sync.completed", "not.real.event"]) {
  try {
    assertEventTypeRegistered(sample);
    if (sample === "not.real.event") unknownSamples.push("catalog accepted unknown type");
  } catch {
    if (sample !== "not.real.event") unknownSamples.push(`catalog rejected valid type: ${sample}`);
  }
}

const report = {
  timelinePlatformVersion: TIMELINE_PLATFORM_VERSION,
  activityEventSchemaVersion: ACTIVITY_EVENT_SCHEMA_VERSION,
  catalogEventCount: EVENT_CATALOG.length,
  catalogCategoryCount: new Set(EVENT_CATALOG.map((e) => e.category)).size,
  discoveryEventCount: listEventTypes("DISCOVERY").length,
  directActivityWrites,
  directLegacyTimelineWrites,
  duplicatePublishers,
  missingIndexes,
  ownershipAssertion: ownershipMissing ? "MISSING" : "OK",
  busPublishApi: busMissing ? "MISSING" : "OK",
  duplicateCatalogTypes: duplicateTypes,
  catalogValidation: unknownSamples,
};

console.log(JSON.stringify(report, null, 2));

if (
  directActivityWrites.length > 0 ||
  directLegacyTimelineWrites.length > 0 ||
  duplicatePublishers.length > 0 ||
  missingIndexes.length > 0 ||
  ownershipMissing ||
  busMissing ||
  duplicateTypes.length > 0 ||
  unknownSamples.length > 0
) {
  process.exit(1);
}
