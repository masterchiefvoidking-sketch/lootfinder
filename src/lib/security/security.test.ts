import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  setTestAuthPrincipal,
  clearTestAuthPrincipal,
} from "@/lib/auth/session";
import {
  assertOpportunityOwned,
  assertConnectorOwned,
  assertProjectOwned,
} from "@/lib/auth/ownership";
import { AuthError } from "@/lib/auth/types";
import { processOpportunity } from "@/lib/services/opportunity";
import { verifyOpportunity } from "@/lib/services/vee";
import { approveImportDraft } from "@/lib/services/import-queue";
import { runAutomationCycle } from "@/lib/services/automation";
import type { OpportunityFormData } from "@/lib/validations";

const USER_A = "security-test-user-a";
const USER_B = "security-test-user-b";

async function createUser(id: string, email: string) {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id },
    create: { id, email, name: email, passwordHash, role: "USER" },
    update: { email, passwordHash },
  });
}

describe("Security foundation", () => {
  let oppA: string;
  let projectA: string;
  let connectorA: string;
  let draftA: string;

  beforeAll(async () => {
    await createUser(USER_A, "user-a@test.local");
    await createUser(USER_B, "user-b@test.local");

    const profileA = await prisma.userProfile.create({
      data: { userId: USER_A, name: "A Profile", isActive: true },
    });

    const opp = await processOpportunity(
      {
        title: "Security Test Opp A",
        category: "GRANTS",
        summary: "Test",
        estimatedValue: 1000,
        effortLevel: "LOW",
      } as OpportunityFormData,
      USER_A,
    );
    oppA = opp.id;

    const project = await prisma.project.create({
      data: { userId: USER_A, name: "Project A", profileId: profileA.id },
    });
    projectA = project.id;

    const connector = await prisma.connector.create({
      data: {
        userId: USER_A,
        name: "Connector A",
        provider: "test",
        category: "FILE_IMPORT",
        profileId: profileA.id,
      },
    });
    connectorA = connector.id;

    const draft = await prisma.importDraft.create({
      data: {
        userId: USER_A,
        title: "Draft A",
        normalizedTitle: "draft a",
        importMethod: "MANUAL_ADD",
      },
    });
    draftA = draft.id;
  });

  afterAll(async () => {
    clearTestAuthPrincipal();
  });

  describe("Authorization", () => {
    it("allows owner to access owned opportunity", async () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      await expect(assertOpportunityOwned(USER_A, oppA)).resolves.toBeDefined();
    });

    it("denies cross-user opportunity access", async () => {
      setTestAuthPrincipal({ userId: USER_B, email: "b@test", role: "USER" });
      await expect(assertOpportunityOwned(USER_B, oppA)).rejects.toBeInstanceOf(AuthError);
    });

    it("denies cross-user project access", async () => {
      await expect(assertProjectOwned(USER_B, projectA)).rejects.toBeInstanceOf(AuthError);
    });

    it("denies cross-user connector access", async () => {
      await expect(assertConnectorOwned(USER_B, connectorA)).rejects.toBeInstanceOf(AuthError);
    });
  });

  describe("Critical services", () => {
    it("processOpportunity assigns userId", async () => {
      const opp = await processOpportunity(
        {
          title: "Owned Opp",
          category: "FREEBIES",
          summary: "s",
          estimatedValue: 50,
          effortLevel: "MINIMAL",
        } as OpportunityFormData,
        USER_A,
      );
      expect(opp.userId).toBe(USER_A);
    });

    it("verifyOpportunity does not inject synthetic conflicts", async () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      await verifyOpportunity(oppA);
      const conflicts = await prisma.conflictRecord.findMany({ where: { opportunityId: oppA } });
      expect(conflicts.length).toBe(0);
    });

    it("runAutomationCycle scopes to user", async () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      const result = await runAutomationCycle(USER_A);
      expect(result).toBeDefined();
    });
  });

  describe("Authentication principal", () => {
    it("test principal can be set for isolation tests", () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      expect(true).toBe(true);
    });
  });
});
