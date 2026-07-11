import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getFinancialSummaryForUser, getFinancialSummaryForProfile, ZERO_MINOR } from "@/lib/finance";
import { AuthorizationError } from "@/lib/auth/authorization";
import { assertProfileOwned } from "@/lib/auth/ownership";

const USER_A = "finance-test-user-a";
const USER_B = "finance-test-user-b";

async function createUser(id: string, email: string) {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id },
    create: { id, email, name: email, passwordHash, role: "USER" },
    update: { email, passwordHash },
  });
}

describe("Financial ownership", () => {
  let profileA: string;
  let profileB: string;

  beforeAll(async () => {
    await createUser(USER_A, "finance-a@test.local");
    await createUser(USER_B, "finance-b@test.local");
    profileA = (
      await prisma.userProfile.create({ data: { userId: USER_A, name: "A", isActive: true } })
    ).id;
    profileB = (
      await prisma.userProfile.create({ data: { userId: USER_B, name: "B", isActive: true } })
    ).id;

    await prisma.incomeRecord.create({
      data: {
        profileId: profileA,
        category: "GRANT",
        amount: 1500,
        status: "CONFIRMED",
      },
    });
  });

  afterAll(async () => {
    await prisma.incomeRecord.deleteMany({
      where: { profileId: { in: [profileA, profileB] } },
    });
    await prisma.userProfile.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
  });

  it("user A summary includes confirmed income", async () => {
    const summary = await getFinancialSummaryForProfile(USER_A, profileA);
    expect(summary.confirmedMoneyReceived).toBeGreaterThan(ZERO_MINOR);
    expect(summary.version).toBe("financial-truth-v1");
  });

  it("user B summary excludes user A income", async () => {
    const summary = await getFinancialSummaryForProfile(USER_B, profileB);
    expect(summary.confirmedMoneyReceived).toBe(ZERO_MINOR);
  });

  it("rejects profile B for user A", async () => {
    await expect(assertProfileOwned(USER_A, profileB)).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("user-level summary is scoped", async () => {
    const summary = await getFinancialSummaryForUser(USER_A);
    expect(summary.confirmedRecordCount).toBeGreaterThanOrEqual(1);
  });
});
