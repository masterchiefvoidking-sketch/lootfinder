#!/usr/bin/env node
/**
 * Stress benchmark — scaled dataset (CI uses --scale=small).
 * Usage: npx tsx scripts/benchmark.ts [--scale=small|medium|full]
 */
import { randomUUID } from "crypto";
import { prisma } from "../src/lib/prisma";
import { timeAsync } from "../src/lib/performance/timing";
import { listTimelineEvents } from "../src/lib/timeline/service";
import { publishTimelineEventBatch } from "../src/lib/timeline/bus";
import { getCommandCenterStats } from "../src/lib/services/command-center";

const SCALE = process.argv.find((a) => a.startsWith("--scale="))?.split("=")[1] ?? "small";

const SCALES: Record<string, { opportunities: number; timeline: number }> = {
  small: { opportunities: 500, timeline: 2_000 },
  medium: { opportunities: 5_000, timeline: 20_000 },
  full: { opportunities: 10_000, timeline: 50_000 },
};

const cfg = SCALES[SCALE] ?? SCALES.small;
const BENCH_USER = "perf-bench-user";

async function ensureBenchUser() {
  return prisma.user.upsert({
    where: { id: BENCH_USER },
    create: {
      id: BENCH_USER,
      email: "perf-bench@lootfinder.local",
      name: "Perf Bench",
      passwordHash: "bench",
      role: "USER",
    },
    update: {},
  });
}

async function seedOpportunities(userId: string, count: number) {
  const batch = 100;
  let created = 0;
  while (created < count) {
    const n = Math.min(batch, count - created);
    await prisma.opportunity.createMany({
      data: Array.from({ length: n }, (_, i) => ({
        userId,
        title: `Bench Opp ${created + i}`,
        category: "GRANTS",
        summary: "Benchmark seed",
        estimatedValue: 1000,
        effortLevel: "LOW",
        riskLevel: "LOW",
      })),
    });
    created += n;
  }
}

async function seedTimeline(userId: string, count: number) {
  const batch = 200;
  let created = 0;
  while (created < count) {
    const n = Math.min(batch, count - created);
    await publishTimelineEventBatch(
      Array.from({ length: n }, (_, i) => ({
        userId,
        category: "SYSTEM" as const,
        eventType: "system.seed.completed",
        title: `Bench event ${created + i}`,
        publisher: "benchmark",
        correlationId: `bench-${Math.floor((created + i) / 100)}`,
      })),
    );
    created += n;
  }
}

async function main() {
  const startMem = process.memoryUsage().heapUsed;
  await ensureBenchUser();

  const existingOpps = await prisma.opportunity.count({ where: { userId: BENCH_USER } });
  const existingEvents = await prisma.activityEvent.count({ where: { userId: BENCH_USER } });

  const seedOpp = await timeAsync(async () => {
    if (existingOpps < cfg.opportunities) {
      await seedOpportunities(BENCH_USER, cfg.opportunities - existingOpps);
    }
  });

  const seedTimelineBench = await timeAsync(async () => {
    if (existingEvents < cfg.timeline) {
      await seedTimeline(BENCH_USER, cfg.timeline - existingEvents);
    }
  });

  const stats = await timeAsync(() => getCommandCenterStats(BENCH_USER));
  const timeline = await timeAsync(() => listTimelineEvents(BENCH_USER, { limit: 50 }));
  const timelinePage2 = await timeAsync(() =>
    listTimelineEvents(BENCH_USER, { limit: 50, cursor: timeline.result.nextCursor }),
  );

  const endMem = process.memoryUsage().heapUsed;

  const report = {
    version: "perf-stress-v1",
    scale: SCALE,
    config: cfg,
    seed: {
      opportunitiesMs: seedOpp.durationMs,
      timelineMs: seedTimelineBench.durationMs,
    },
    queries: {
      commandCenterStatsMs: stats.durationMs,
      timelineFirstPageMs: timeline.durationMs,
      timelineSecondPageMs: timelinePage2.durationMs,
    },
    memory: {
      heapDeltaMb: Math.round((endMem - startMem) / 1024 / 1024),
    },
    thresholds: {
      timelineFirstPageMaxMs: 1500,
      commandCenterStatsMaxMs: 2000,
    },
    passed:
      timeline.durationMs <= 1500 &&
      stats.durationMs <= 2000,
  };

  console.log(JSON.stringify(report, null, 2));
  if (!report.passed) process.exit(1);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
