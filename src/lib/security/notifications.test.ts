import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  clearTestAuthPrincipal,
} from "@/lib/auth/session";
import { AuthorizationError } from "@/lib/auth/authorization";
import {
  publishNotification,
  markNotificationRead,
  dismissNotification,
  countUnreadNotifications,
  listNotifications,
} from "@/lib/notifications";

const USER_A = "notif-test-user-a";
const USER_B = "notif-test-user-b";

async function createUser(id: string, email: string) {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id },
    create: { id, email, name: email, passwordHash, role: "USER" },
    update: { email, passwordHash },
  });
}

describe("Canonical notifications", () => {
  let notificationA: string;

  beforeAll(async () => {
    await createUser(USER_A, "notif-a@test.local");
    await createUser(USER_B, "notif-b@test.local");

    const created = await publishNotification({
      userId: USER_A,
      type: "SYSTEM_NOTICE",
      category: "SYSTEM",
      priority: "MEDIUM",
      title: "Test notification",
      message: "Owned by user A",
      dedupe: { key: `test:${USER_A}:system` },
    });
    notificationA = created.id;
  });

  afterAll(async () => {
    await prisma.notification.deleteMany({
      where: { userId: { in: [USER_A, USER_B] } },
    });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
    clearTestAuthPrincipal();
  });

  it("prevents user B from reading user A notification", async () => {
    await expect(markNotificationRead(USER_B, notificationA)).rejects.toBeInstanceOf(
      AuthorizationError,
    );
  });

  it("allows user A to mark read", async () => {
    await markNotificationRead(USER_A, notificationA);
    const count = await countUnreadNotifications(USER_A);
    expect(count).toBe(0);
  });

  it("dedupes by user-scoped key", async () => {
    const first = await publishNotification({
      userId: USER_A,
      type: "OPPORTUNITY_DISCOVERED",
      category: "OPPORTUNITY",
      priority: "HIGH",
      title: "Dedupe test",
      message: "v1",
      dedupe: { key: "dedupe-test:opp-1" },
    });
    const second = await publishNotification({
      userId: USER_A,
      type: "OPPORTUNITY_DISCOVERED",
      category: "OPPORTUNITY",
      priority: "HIGH",
      title: "Dedupe test",
      message: "v2",
      dedupe: { key: "dedupe-test:opp-1" },
    });
    expect(second.id).toBe(first.id);
    expect(second.message).toBe("v2");
  });

  it("does not dedupe across users", async () => {
    const a = await publishNotification({
      userId: USER_A,
      type: "SYSTEM_NOTICE",
      category: "SYSTEM",
      priority: "LOW",
      title: "Cross-user dedupe A",
      message: "a",
      dedupe: { key: "shared-key-test" },
    });
    const b = await publishNotification({
      userId: USER_B,
      type: "SYSTEM_NOTICE",
      category: "SYSTEM",
      priority: "LOW",
      title: "Cross-user dedupe B",
      message: "b",
      dedupe: { key: "shared-key-test" },
    });
    expect(a.id).not.toBe(b.id);
  });

  it("lists only owned notifications", async () => {
    const { items } = await listNotifications({ userId: USER_B });
    expect(items.every((n) => n.userId === USER_B)).toBe(true);
    expect(items.some((n) => n.id === notificationA)).toBe(false);
  });

  it("dismissal blocks dedupe revival by default", async () => {
    const n = await publishNotification({
      userId: USER_A,
      type: "REMINDER_DUE",
      category: "DEADLINE",
      priority: "HIGH",
      title: "Dismiss test",
      message: "due",
      dedupe: { key: "dismiss-dedupe-test" },
    });
    await dismissNotification(USER_A, n.id);
    const again = await publishNotification({
      userId: USER_A,
      type: "REMINDER_DUE",
      category: "DEADLINE",
      priority: "HIGH",
      title: "Dismiss test",
      message: "due again",
      dedupe: { key: "dismiss-dedupe-test" },
    });
    expect(again.dismissedAt).not.toBeNull();
    expect(again.message).not.toBe("due again");
  });
});
