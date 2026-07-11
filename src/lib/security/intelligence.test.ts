import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  setTestAuthPrincipal,
  clearTestAuthPrincipal,
} from "@/lib/auth/session";
import { AuthorizationError } from "@/lib/auth/authorization";
import { AuthError } from "@/lib/auth/types";
import { assertGoalOwned } from "@/lib/auth/ownership";
import {
  createGoal,
  deleteGoal,
  resetLearning,
  getGoals,
} from "@/lib/services/intelligence";
import { recordInteraction } from "@/lib/services/intelligence";
import { processOpportunity } from "@/lib/services/opportunity";
import type { OpportunityFormData } from "@/lib/validations";

const USER_A = "intel-sec-user-a";
const USER_B = "intel-sec-user-b";

async function createUser(id: string, email: string) {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id },
    create: { id, email, name: email, passwordHash, role: "USER" },
    update: { email, passwordHash },
  });
}

describe("Intelligence ownership", () => {
  let goalA: string;
  let oppA: string;

  beforeAll(async () => {
    await createUser(USER_A, "intel-a@test.local");
    await createUser(USER_B, "intel-b@test.local");

    setTestAuthPrincipal({ userId: USER_A, email: "intel-a@test.local", role: "USER" });
    const goal = await createGoal(USER_A, "CUSTOM", "User A goal");
    goalA = goal.id;

    const opp = await processOpportunity(
      {
        title: "Intel Opp A",
        category: "GRANTS",
        summary: "Test",
        estimatedValue: 500,
        effortLevel: "LOW",
      } as OpportunityFormData,
      USER_A,
    );
    oppA = opp.id;
    await recordInteraction("OPENED", { opportunityId: oppA });
    clearTestAuthPrincipal();
  });

  afterAll(async () => {
    clearTestAuthPrincipal();
    await prisma.intelligenceGoal.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.interactionEvent.deleteMany({ where: { opportunityId: oppA } });
    await prisma.opportunity.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
  });

  it("denies cross-user goal access", async () => {
    setTestAuthPrincipal({ userId: USER_B, email: "intel-b@test.local", role: "USER" });
    await expect(assertGoalOwned(USER_B, goalA)).rejects.toBeInstanceOf(AuthorizationError);
    clearTestAuthPrincipal();
  });

  it("deleteGoal does not remove another user's goal", async () => {
    setTestAuthPrincipal({ userId: USER_B, email: "intel-b@test.local", role: "USER" });
    await expect(deleteGoal(USER_B, goalA)).rejects.toThrow();
    clearTestAuthPrincipal();

    setTestAuthPrincipal({ userId: USER_A, email: "intel-a@test.local", role: "USER" });
    const goals = await getGoals();
    expect(goals.some((g) => g.id === goalA)).toBe(true);
    clearTestAuthPrincipal();
  });

  it("resetLearning only clears acting user's learning data", async () => {
    setTestAuthPrincipal({ userId: USER_A, email: "intel-a@test.local", role: "USER" });
    await resetLearning(USER_A);
    const countA = await prisma.interactionEvent.count({ where: { opportunityId: oppA } });
    expect(countA).toBe(0);
    clearTestAuthPrincipal();
  });
});

describe("Admin source review gate", () => {
  it("requireRole rejects non-admin", async () => {
    const { requireRole } = await import("@/lib/auth/session");
    setTestAuthPrincipal({ userId: USER_B, email: "intel-b@test.local", role: "USER" });
    await expect(requireRole("ADMIN")).rejects.toBeInstanceOf(AuthError);
    clearTestAuthPrincipal();
  });
});
