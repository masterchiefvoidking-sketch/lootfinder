#!/usr/bin/env node
/**
 * Baseline benchmark — run before/after optimizations.
 * Records dev tooling times + sample query latencies on current DB.
 */
import { execSync } from "child_process";
import { prisma } from "../src/lib/prisma";
import { timeAsync } from "../src/lib/performance/timing";
import { listTimelineEvents } from "../src/lib/timeline/service";
import { searchOpportunities } from "../src/lib/services/command-center";
import { getCommandCenterStats } from "../src/lib/services/command-center";

function measureCommand(label: string, cmd: string): number {
  const start = Date.now();
  try {
    execSync(cmd, { stdio: "ignore", cwd: process.cwd() });
    return Date.now() - start;
  } catch {
    return -1;
  }
}

async function main() {
  const user = await prisma.user.findFirst({ select: { id: true } });
  const userId = user?.id ?? "benchmark-missing-user";

  const tooling = {
    typecheckMs: measureCommand("typecheck", "npm run typecheck"),
    unitTestsMs: measureCommand("unit-tests", "npm test"),
    buildMs: measureCommand("build", "npm run build"),
  };

  const queries: Record<string, number> = {};

  if (user) {
    const stats = await timeAsync(() => getCommandCenterStats(userId));
    queries.commandCenterStatsMs = stats.durationMs;

    const search = await timeAsync(() => searchOpportunities(userId, { pageSize: 24 }));
    queries.opportunitySearchMs = search.durationMs;

    const timeline = await timeAsync(() => listTimelineEvents(userId, { limit: 50 }));
    queries.timelineListMs = timeline.durationMs;

    const counts = await timeAsync(async () => ({
      opportunities: await prisma.opportunity.count({ where: { userId } }),
      activityEvents: await prisma.activityEvent.count({ where: { userId } }),
      notifications: await prisma.notification.count({ where: { userId } }),
    }));
    queries.countsMs = counts.durationMs;
  }

  const report = {
    version: "perf-baseline-v1",
    measuredAt: new Date().toISOString(),
    tooling,
    queries,
    dataset: user
      ? {
          userId,
          note: "Query timings on current dev database",
        }
      : { note: "No seed user — query timings skipped" },
  };

  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
