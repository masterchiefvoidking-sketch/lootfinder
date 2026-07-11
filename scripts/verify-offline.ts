#!/usr/bin/env node
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

const required = [
  "src/lib/mobile/client/offline-store.ts",
  "src/lib/mobile/client/offline-queue-client.ts",
  "src/lib/mobile/client/cache.ts",
  "src/lib/mobile/offline-queue.ts",
  "src/components/mobile/offline-provider.tsx",
];

for (const f of required) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing: ${f}`);
}

const store = readFileSync(join(ROOT, "src/lib/mobile/client/offline-store.ts"), "utf8");
if (!store.includes("IndexedDB")) failures.push("offline store must use IndexedDB");

const queue = readFileSync(join(ROOT, "src/lib/mobile/offline-queue.ts"), "utf8");
if (!queue.includes("MAX_SYNC_ATTEMPTS")) failures.push("offline queue must define retry limits");

const provider = readFileSync(join(ROOT, "src/components/mobile/offline-provider.tsx"), "utf8");
if (!provider.includes("Offline")) failures.push("offline provider required");

console.log(JSON.stringify({ failures, passed: failures.length === 0 }, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
