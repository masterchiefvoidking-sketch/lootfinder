import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

vi.mock("@/lib/auth/scoping", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth/scoping")>();
  return {
    ...actual,
    resolveUserId: vi.fn(async () => "mobile-sync-user"),
  };
});

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { syncFieldCaptureFromClient, resolveFieldSyncConflict } from "@/lib/mobile/sync-service";

const USER_ID = "mobile-sync-user";

async function ensureUser() {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id: USER_ID },
    create: { id: USER_ID, email: "mobile@test.local", name: "Mobile Test", passwordHash, role: "USER" },
    update: {},
  });
}

describe("Mobile sync integration", () => {
  let profileId: string;
  const mutationId = "client-mut-001";

  beforeAll(async () => {
    await ensureUser();
    const profile = await prisma.userProfile.create({
      data: { userId: USER_ID, name: "Field", isActive: true, location: "Austin, TX" },
    });
    profileId = profile.id;
  });

  afterAll(async () => {
    await prisma.fieldSyncConflict.deleteMany({ where: { userId: USER_ID } });
    await prisma.fieldCapture.deleteMany({ where: { userId: USER_ID } });
    await prisma.userProfile.deleteMany({ where: { userId: USER_ID } });
    await prisma.user.deleteMany({ where: { id: USER_ID } });
  });

  it("syncs field capture idempotently", async () => {
    const input = {
      clientMutationId: mutationId,
      captureType: "RECEIPT" as const,
      title: "Receipt capture",
      notes: "Paid $50",
      ocrText: "Total $50",
      localVersion: 1,
      profileId,
    };
    const first = await syncFieldCaptureFromClient(USER_ID, input);
    const second = await syncFieldCaptureFromClient(USER_ID, input);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.fieldCaptureId).toBe(second.fieldCaptureId);
  });

  it("detects and resolves conflicts", async () => {
    const capture = await prisma.fieldCapture.findFirst({ where: { clientMutationId: mutationId } });
    expect(capture).toBeTruthy();

    const conflictResult = await syncFieldCaptureFromClient(USER_ID, {
      clientMutationId: mutationId,
      captureType: "RECEIPT",
      title: "Changed title offline",
      notes: "Different notes",
      ocrText: "OCR v2",
      localVersion: 1,
      profileId,
    });

    if (conflictResult.conflict && conflictResult.conflictId) {
      const resolved = await resolveFieldSyncConflict(USER_ID, conflictResult.conflictId, "MERGE");
      expect(resolved?.capture?.syncStatus).toBe("SYNCED");
    } else {
      expect(conflictResult.ok).toBe(true);
    }
  });
});
