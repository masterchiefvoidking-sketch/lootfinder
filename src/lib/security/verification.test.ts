import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { getVerificationSummary, getVerificationTrustBatch } from "@/lib/verification/query";
import { filterLiveEvidence, projectDbEvidence } from "@/lib/verification/evidence";
import { AuthorizationError } from "@/lib/auth/authorization";

const USER_A = "verify-test-user-a";
const USER_B = "verify-test-user-b";

async function createUser(id: string, email: string) {
  await prisma.user.upsert({
    where: { id },
    create: { id, email, name: id, role: "USER" },
    update: {},
  });
}

describe("verification ownership", () => {
  let oppA: string;
  let oppB: string;

  beforeAll(async () => {
    await createUser(USER_A, "verify-a@test.local");
    await createUser(USER_B, "verify-b@test.local");
    const profileA = await prisma.userProfile.create({
      data: { userId: USER_A, name: "A", isActive: true },
    });
    void profileA;
    await prisma.userProfile.create({
      data: { userId: USER_B, name: "B", isActive: true },
    });
    const [a, b] = await Promise.all([
      prisma.opportunity.create({
        data: {
          userId: USER_A,
          title: "Verify Test A",
          summary: "Test",
          category: "GRANTS",
          estimatedValue: 1000,
          effortLevel: "LOW",
          eligibility: "Test",
        },
      }),
      prisma.opportunity.create({
        data: {
          userId: USER_B,
          title: "Verify Test B",
          summary: "Test",
          category: "GRANTS",
          estimatedValue: 2000,
          effortLevel: "LOW",
          eligibility: "Test",
        },
      }),
    ]);
    oppA = a.id;
    oppB = b.id;
  });

  afterAll(async () => {
    await prisma.opportunity.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.userProfile.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
  });

  it("scopes verification summary to opportunity owner", async () => {
    const summary = await getVerificationSummary(oppA, USER_A);
    expect(summary.opportunityId).toBe(oppA);
    await expect(getVerificationSummary(oppA, USER_B)).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("batch trust excludes cross-user data", async () => {
    const batch = await getVerificationTrustBatch(USER_A, [oppA, oppB]);
    expect(batch.has(oppA)).toBe(true);
    expect(batch.has(oppB)).toBe(false);
  });

  it("synthetic evidence never counts in live filter", () => {
    const records = [
      projectDbEvidence(
        {
          id: "1",
          opportunityId: oppA,
          sourceId: null,
          title: "Demo",
          claimType: "THIRD_PARTY",
          field: "estimatedValue",
          value: "99999",
          sourceUrl: null,
          sourceName: "Demo",
          isPrimary: false,
          confidence: 99,
          isSynthetic: true,
          independenceGroup: "demo",
          capturedAt: new Date(),
          notes: "__SYNTHETIC_DEMO__",
        },
        false,
      ),
    ];
    expect(filterLiveEvidence(records)).toHaveLength(0);
  });
});
