import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { publishTimelineEvent, listTimelineEvents, deleteTimelineEvent } from "@/lib/timeline";
import { assertActivityEventOwned } from "@/lib/auth/ownership";
import { AuthorizationError } from "@/lib/auth/authorization";

const USER_A = "timeline-sec-user-a";
const USER_B = "timeline-sec-user-b";

async function createUser(id: string, email: string) {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id },
    create: { id, email, name: email, passwordHash, role: "USER" },
    update: { email, passwordHash },
  });
}

describe("timeline ownership and visibility", () => {
  let eventA: string;

  beforeAll(async () => {
    await createUser(USER_A, "timeline-a@test.local");
    await createUser(USER_B, "timeline-b@test.local");

    const published = await publishTimelineEvent({
      userId: USER_A,
      category: "DISCOVERY",
      eventType: "discovery.opportunity.created",
      title: "Private discovery event",
      publisher: "discovery",
      source: { type: "opportunity", id: "opp-a" },
    });
    eventA = published.id;

    await publishTimelineEvent({
      userId: USER_B,
      category: "SYSTEM",
      eventType: "system.seed.completed",
      title: "User B system event",
      publisher: "system",
      visibility: "INTERNAL",
    });
  });

  afterAll(async () => {
    await prisma.activityEvent.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
  });

  it("scopes listTimelineEvents to owner", async () => {
    const listA = await listTimelineEvents(USER_A);
    const listB = await listTimelineEvents(USER_B);
    expect(listA.items.some((e) => e.id === eventA)).toBe(true);
    expect(listB.items.some((e) => e.id === eventA)).toBe(false);
  });

  it("assertActivityEventOwned blocks cross-user access", async () => {
    await assertActivityEventOwned(USER_A, eventA);
    await expect(assertActivityEventOwned(USER_B, eventA)).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("hides INTERNAL events from other users lists", async () => {
    const listA = await listTimelineEvents(USER_A);
    expect(listA.items.every((e) => e.visibility !== "INTERNAL" || e.userId === USER_A)).toBe(true);
  });

  it("deleteTimelineEvent requires ownership", async () => {
    await expect(deleteTimelineEvent(USER_B, eventA)).rejects.toBeInstanceOf(AuthorizationError);
    await deleteTimelineEvent(USER_A, eventA);
    const listA = await listTimelineEvents(USER_A);
    expect(listA.items.some((e) => e.id === eventA)).toBe(false);
  });
});
