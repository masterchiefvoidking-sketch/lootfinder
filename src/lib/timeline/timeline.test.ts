import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  publishTimelineEvent,
  publishTimelineEventBatch,
  listTimelineEvents,
  getCorrelationChain,
  getActivityThread,
  archiveTimelineEvent,
  pinTimelineEvent,
  favoriteTimelineEvent,
  restoreTimelineEvent,
} from "@/lib/timeline";
import { newCorrelationId, threadIdFor } from "@/lib/timeline/correlate";
import { renderActivityEvent } from "@/lib/timeline/render";
import { EVENT_CATALOG, assertEventTypeRegistered } from "@/lib/timeline/catalog";
import { recordTimelineEvent } from "@/lib/services/timeline";

const USER = "timeline-unit-user";

async function ensureUser() {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id: USER },
    create: { id: USER, email: "timeline-unit@test.local", name: "Timeline", passwordHash, role: "USER" },
    update: { email: "timeline-unit@test.local", passwordHash },
  });
}

describe("canonical timeline platform", () => {
  let opportunityId: string;
  const correlationId = newCorrelationId();

  beforeAll(async () => {
    await ensureUser();
    const opp = await prisma.opportunity.create({
      data: {
        userId: USER,
        title: "Timeline Test Grant",
        category: "GRANTS",
        summary: "Test",
        effortLevel: "LOW",
        estimatedValue: 1000,
      },
    });
    opportunityId = opp.id;
  });

  afterAll(async () => {
    await prisma.activityEvent.deleteMany({ where: { userId: USER } });
    await prisma.opportunity.deleteMany({ where: { userId: USER } });
    await prisma.user.deleteMany({ where: { id: USER } });
  });

  it("registers all catalog event types uniquely", () => {
    const types = new Set(EVENT_CATALOG.map((e) => e.type));
    expect(types.size).toBe(EVENT_CATALOG.length);
    expect(() => assertEventTypeRegistered("discovery.opportunity.created")).not.toThrow();
    expect(() => assertEventTypeRegistered("unknown.event")).toThrow();
  });

  it("publishes through the event bus with correlation", async () => {
    const event = await publishTimelineEvent({
      userId: USER,
      category: "DISCOVERY",
      eventType: "discovery.opportunity.created",
      title: "Grant discovered",
      summary: "New opportunity in feed",
      source: { type: "opportunity", id: opportunityId },
      publisher: "discovery",
      correlationId,
      threadId: threadIdFor("opportunity", opportunityId),
      deepLink: `/opportunities/${opportunityId}`,
    });
    expect(event.correlationId).toBe(correlationId);
    expect(event.publisher).toBe("discovery");
  });

  it("maps legacy recordTimelineEvent to catalog types", async () => {
    const legacy = await recordTimelineEvent(opportunityId, "CREATED", "Opportunity created via legacy API");
    expect(legacy.eventType).toBe("legacy.opportunity.created");
    expect(legacy.userId).toBe(USER);
  });

  it("lists user-scoped events with cursor pagination", async () => {
    const batch = await publishTimelineEventBatch([
      {
        userId: USER,
        category: "FUNDING",
        eventType: "funding.application.started",
        title: "Application started",
        publisher: "funding",
        source: { type: "opportunity", id: opportunityId },
        correlationId,
      },
      {
        userId: USER,
        category: "FUNDING",
        eventType: "funding.application.submitted",
        title: "Application submitted",
        publisher: "funding",
        source: { type: "opportunity", id: opportunityId },
        correlationId,
      },
    ]);
    expect(batch).toHaveLength(2);

    const page1 = await listTimelineEvents(USER, { limit: 2 });
    expect(page1.items.length).toBe(2);
    expect(page1.nextCursor).toBeTruthy();

    const page2 = await listTimelineEvents(USER, { limit: 2, cursor: page1.nextCursor });
    expect(page2.items.length).toBeGreaterThan(0);
  });

  it("groups correlation chains and activity threads", async () => {
    const chain = await getCorrelationChain(USER, correlationId);
    expect(chain.items.length).toBeGreaterThanOrEqual(2);

    const thread = await getActivityThread(USER, threadIdFor("opportunity", opportunityId));
    expect(thread.items.length).toBeGreaterThan(0);
  });

  it("supports archive, pin, favorite, and restore", async () => {
    const { items } = await listTimelineEvents(USER, { limit: 1 });
    const id = items[0]!.id;

    const archived = await archiveTimelineEvent(USER, id);
    expect(archived.status).toBe("ARCHIVED");

    const restored = await restoreTimelineEvent(USER, id);
    expect(restored.status).toBe("ACTIVE");

    const pinned = await pinTimelineEvent(USER, id);
    expect(pinned.status).toBe("PINNED");

    const favorited = await favoriteTimelineEvent(USER, id, true);
    expect(favorited.isFavorite).toBe(true);
  });

  it("renders funding and connector metrics from metadata", () => {
    const rendered = renderActivityEvent(
      {
        id: "x",
        userId: USER,
        profileId: null,
        category: "FUNDING",
        eventType: "funding.award.received",
        severity: "INFO",
        priority: "HIGH",
        visibility: "USER",
        status: "ACTIVE",
        title: "Award received",
        subtitle: "",
        summary: "Funds deposited",
        descriptionMd: "",
        tags: [],
        sourceType: "funding_record",
        sourceId: "f1",
        relatedObjects: [],
        threadId: null,
        correlationId: null,
        deepLink: "/funding/f1",
        publisher: "funding",
        schemaVersion: "activity-event-v1",
        isFavorite: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      { amount: 5000, status: "APPROVED", deadline: "2026-08-01", source: "SBA" },
    );
    expect(rendered.metrics.some((m) => m.label === "Amount")).toBe(true);
    expect(rendered.actions.some((a) => a.label === "Open")).toBe(true);
  });

  it("handles high-volume publish benchmark (scaled)", async () => {
    const start = Date.now();
    const inputs = Array.from({ length: 200 }, (_, i) => ({
      userId: USER,
      category: "SYSTEM" as const,
      eventType: "system.seed.completed",
      title: `Bench event ${i}`,
      publisher: "system",
      metadata: { index: i },
    }));
    await publishTimelineEventBatch(inputs);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(60_000);
  }, 90_000);
});
