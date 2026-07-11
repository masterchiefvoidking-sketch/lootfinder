#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { prisma } from "../src/lib/prisma";
import { timeAsync } from "../src/lib/performance/timing";
import { listTimelineEvents } from "../src/lib/timeline/service";
import { getCommandCenterStats } from "../src/lib/services/command-center";
import { listNotifications } from "../src/lib/notifications";

const ROOT = process.cwd();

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

const unboundedFindMany: string[] = [];
const FIND_MANY = /prisma\.\w+\.findMany\(/g;

for (const file of walk(join(ROOT, "src/lib"))) {
  const rel = file.replace(ROOT + "/", "");
  const content = readFileSync(file, "utf8");
  if (!FIND_MANY.test(content)) continue;
  FIND_MANY.lastIndex = 0;

  const blocks = content.split(/prisma\.\w+\.findMany\(/);
  for (let i = 1; i < blocks.length; i++) {
    const chunk = blocks[i]!.slice(0, 400);
    if (!/\btake\s*:/.test(chunk) && !rel.includes("migrate.ts")) {
      unboundedFindMany.push(`${rel}: findMany without take (block ${i})`);
    }
  }
}

async function profileLiveQueries(userId: string) {
  const results: Array<{ name: string; ms: number }> = [];

  const tests: Array<[string, () => Promise<unknown>]> = [
    ["commandCenterStats", () => getCommandCenterStats(userId)],
    ["timelineList50", () => listTimelineEvents(userId, { limit: 50 })],
    ["notifications50", () => listNotifications({ userId, limit: 50 })],
    ["opportunityCount", () => prisma.opportunity.count({ where: { userId } })],
    ["activityEventCount", () => prisma.activityEvent.count({ where: { userId } })],
  ];

  for (const [name, fn] of tests) {
    const timed = await timeAsync(fn);
    results.push({ name, ms: timed.durationMs });
  }

  return results.sort((a, b) => b.ms - a.ms);
}

async function main() {
  const user = await prisma.user.findFirst({ select: { id: true } });
  const live = user ? await profileLiveQueries(user.id) : [];

  const report = {
    version: "profile-queries-v1",
    unboundedFindMany: unboundedFindMany.slice(0, 30),
    unboundedCount: unboundedFindMany.length,
    slowestQueries: live,
    note: "Static scan flags findMany without take; live profile uses current dev DB",
  };

  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
