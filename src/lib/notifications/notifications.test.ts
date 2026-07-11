import { describe, it, expect } from "vitest";
import {
  deriveNotificationStatus,
  assertTransitionAllowed,
  isUnreadActive,
  activeNotificationWhere,
} from "./state-machine";
import { sanitizeNotificationMetadata } from "./metadata";
import { categoryForType, priorityForType } from "./labels";

describe("notification state machine", () => {
  it("derives UNREAD by default", () => {
    expect(
      deriveNotificationStatus({
        isRead: false,
        readAt: null,
        snoozedUntil: null,
        dismissedAt: null,
        archivedAt: null,
        expiresAt: null,
      }),
    ).toBe("UNREAD");
  });

  it("derives SNOOZED when snoozedUntil is in the future", () => {
    const future = new Date(Date.now() + 60_000);
    expect(
      deriveNotificationStatus({
        isRead: false,
        readAt: null,
        snoozedUntil: future,
        dismissedAt: null,
        archivedAt: null,
        expiresAt: null,
      }),
    ).toBe("SNOOZED");
  });

  it("rejects snooze on expired notifications", () => {
    const past = new Date(Date.now() - 60_000);
    expect(() => assertTransitionAllowed("EXPIRED", "SNOOZED")).toThrow();
    expect(
      deriveNotificationStatus({
        isRead: false,
        readAt: null,
        snoozedUntil: null,
        dismissedAt: null,
        archivedAt: null,
        expiresAt: past,
      }),
    ).toBe("EXPIRED");
  });

  it("counts only active unread notifications", () => {
    const now = new Date();
    expect(
      isUnreadActive({
        isRead: false,
        readAt: null,
        snoozedUntil: null,
        dismissedAt: null,
        archivedAt: null,
        expiresAt: null,
      }),
    ).toBe(true);
    expect(
      isUnreadActive({
        isRead: false,
        readAt: null,
        snoozedUntil: new Date(now.getTime() + 60_000),
        dismissedAt: null,
        archivedAt: null,
        expiresAt: null,
      }),
    ).toBe(false);
  });

  it("builds active feed filters", () => {
    const where = activeNotificationWhere();
    expect(where.archivedAt).toBeNull();
    expect(where.dismissedAt).toBeNull();
  });
});

describe("notification metadata", () => {
  it("strips sensitive keys", () => {
    const out = sanitizeNotificationMetadata({
      reason: "ok",
      password: "secret",
      token: "abc",
    });
    expect(out.reason).toBe("ok");
    expect(out.password).toBeUndefined();
    expect(out.token).toBeUndefined();
  });
});

describe("notification labels", () => {
  it("maps legacy automation types to categories", () => {
    expect(categoryForType("DEADLINE_SOON")).toBe("DEADLINE");
    expect(priorityForType("LEGENDARY_LOOT")).toBe("CRITICAL");
  });

  it("maps canonical types", () => {
    expect(categoryForType("RADAR_CHANGE_DETECTED")).toBe("RADAR");
    expect(categoryForType("APPROVAL_REQUIRED")).toBe("APPROVAL");
  });
});
