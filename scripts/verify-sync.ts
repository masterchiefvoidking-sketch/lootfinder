#!/usr/bin/env node
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

const required = [
  "src/lib/mobile/sync-service.ts",
  "src/lib/mobile/conflict.ts",
  "src/lib/mobile/client/sync-engine.ts",
  "src/app/field/actions.ts",
];

for (const f of required) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing: ${f}`);
}

const schema = readFileSync(join(ROOT, "prisma/schema.prisma"), "utf8");
for (const model of ["FieldSyncConflict", "FieldSyncStatus"]) {
  if (!schema.includes(model)) failures.push(`schema missing ${model}`);
}

const sync = readFileSync(join(ROOT, "src/lib/mobile/sync-service.ts"), "utf8");
if (!sync.includes("clientMutationId")) failures.push("sync service must use clientMutationId for idempotency");
if (!sync.includes("detectFieldCaptureConflict")) failures.push("sync service must detect conflicts");

const engine = readFileSync(join(ROOT, "src/lib/mobile/client/sync-engine.ts"), "utf8");
if (!engine.includes("runSyncCycle")) failures.push("sync engine must expose runSyncCycle");

console.log(JSON.stringify({ failures, passed: failures.length === 0 }, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
