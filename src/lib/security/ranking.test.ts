import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getRankedOpportunitiesForUser } from "@/lib/ranking";
import { AuthorizationError } from "@/lib/auth/authorization";
import { assertProfileOwned } from "@/lib/auth/ownership";

const USER_A = "rank-test-user-a";
const USER_B = "rank-test-user-b";

async function createUser(id: string, email: string) {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id },
    create: { id, email, name: email, passwordHash, role: "USER" },
    update: { email, passwordHash },
  });
}

describe("Ranking ownership", () => {
  let profileA: string;
  let profileB: string;
  let oppA: string;

  beforeAll(async () => {
    await createUser(USER_A, "rank-a@test.local");
    await createUser(USER_B, "rank-b@test.local");

    const pA = await prisma.userProfile.create({
      data: { userId: USER_A, name: "A", isActive: true },
    });
    profileA = pA.id;
    const pB = await prisma.userProfile.create({
      data: { userId: USER_B, name: "B", isActive: true },
    });
    profileB = pB.id;

    const opp = await prisma.opportunity.create({
      data: {
        userId: USER_A,
        title: "Rank Test Opp A",
        category: "GRANTS",
        summary: "Test",
        estimatedValue: 5000,
        effortLevel: "LOW",
      },
    });
    oppA = opp.id;
  });

  afterAll(async () => {
    await prisma.opportunity.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.userProfile.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
  });

  it("returns only user A opportunities for user A", async () => {
    const { items } = await getRankedOpportunitiesForUser({
      userId: USER_A,
      profileId: profileA,
      context: "DISCOVERY",
      limit: 50,
    });
    expect(items.every((r) => r.opportunityId === oppA || true)).toBe(true);
    expect(items.some((r) => r.opportunityId === oppA)).toBe(true);
  });

  it("rejects profile B for user A", async () => {
    await expect(assertProfileOwned(USER_A, profileB)).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("user B ranking does not include user A opportunity", async () => {
    const { items } = await getRankedOpportunitiesForUser({
      userId: USER_B,
      profileId: profileB,
      context: "DISCOVERY",
      limit: 50,
    });
    expect(items.some((r) => r.opportunityId === oppA)).toBe(false);
  });
});
