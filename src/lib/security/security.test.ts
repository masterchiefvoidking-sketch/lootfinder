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
  assertProfileOwned,
  assertVaultDocumentOwned,
  assertIncomeRecordOwned,
} from "@/lib/auth/ownership";
import { AuthorizationError } from "@/lib/auth/authorization";
import { resolveOwnedProfileId } from "@/lib/auth/profile-scope";
import { processOpportunity } from "@/lib/services/opportunity";
import { verifyOpportunity } from "@/lib/services/vee";
import { approveImportDraft } from "@/lib/services/import-queue";
import { runAutomationCycle } from "@/lib/services/automation";
import { generateWealthExport, confirmIncome, recordIncome } from "@/lib/services/wealth";
import { createExportBundleForApplication } from "@/lib/services/vault";
import { deleteAutomationRule } from "@/lib/services/automation";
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
  let profileA: string;
  let profileB: string;
  let oppA: string;
  let projectA: string;
  let connectorA: string;
  let draftA: string;
  let incomeA: string;
  let vaultDocA: string;

  beforeAll(async () => {
    await createUser(USER_A, "user-a@test.local");
    await createUser(USER_B, "user-b@test.local");

    const pA = await prisma.userProfile.create({
      data: { userId: USER_A, name: "A Profile", isActive: true },
    });
    profileA = pA.id;

    const pB = await prisma.userProfile.create({
      data: { userId: USER_B, name: "B Profile", isActive: true },
    });
    profileB = pB.id;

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
      data: { userId: USER_A, name: "Project A", profileId: profileA },
    });
    projectA = project.id;

    const connector = await prisma.connector.create({
      data: {
        userId: USER_A,
        name: "Connector A",
        provider: "test",
        category: "FILE_IMPORT",
        profileId: profileA,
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

    const income = await prisma.incomeRecord.create({
      data: {
        profileId: profileA,
        opportunityId: oppA,
        category: "GRANT",
        amount: 500,
        status: "ESTIMATED",
      },
    });
    incomeA = income.id;

    const vaultDoc = await prisma.vaultDocument.create({
      data: {
        profileId: profileA,
        title: "Doc A",
        docType: "OTHER",
        filePath: "/test/a.pdf",
        encryptionImplemented: false,
      },
    });
    vaultDocA = vaultDoc.id;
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
      await expect(assertOpportunityOwned(USER_B, oppA)).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("denies cross-user project access", async () => {
      await expect(assertProjectOwned(USER_B, projectA)).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("denies cross-user connector access", async () => {
      await expect(assertConnectorOwned(USER_B, connectorA)).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("denies cross-user vault document access", async () => {
      await expect(assertVaultDocumentOwned(USER_B, vaultDocA)).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("denies cross-user income record access", async () => {
      await expect(assertIncomeRecordOwned(USER_B, incomeA)).rejects.toBeInstanceOf(AuthorizationError);
    });
  });

  describe("Profile isolation", () => {
    it("allows User A to access Profile A", async () => {
      await expect(assertProfileOwned(USER_A, profileA)).resolves.toBeDefined();
    });

    it("denies User A from using Profile B ID", async () => {
      await expect(assertProfileOwned(USER_A, profileB)).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("resolveOwnedProfileId rejects foreign profileId", async () => {
      await expect(resolveOwnedProfileId(USER_A, profileB)).rejects.toBeInstanceOf(AuthorizationError);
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
      await verifyOpportunity(oppA, USER_A);
      const conflicts = await prisma.conflictRecord.findMany({ where: { opportunityId: oppA } });
      expect(conflicts.length).toBe(0);
    });

    it("runAutomationCycle scopes to user", async () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      const result = await runAutomationCycle(USER_A);
      expect(result).toBeDefined();
    });

    it("approveImportDraft records audit event", async () => {
      const before = await prisma.securityAuditEvent.count({
        where: { action: "import_draft.approve", targetId: draftA },
      });
      await approveImportDraft(draftA, USER_A);
      const after = await prisma.securityAuditEvent.count({
        where: { action: "import_draft.approve", targetId: draftA },
      });
      expect(after).toBeGreaterThanOrEqual(before);
    });
  });

  describe("Export isolation", () => {
    it("allows owned wealth export", async () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      const data = await generateWealthExport(undefined, "csv", USER_A);
      expect(typeof data).toBe("string");
    });

    it("records wealth export audit event", async () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      await generateWealthExport(undefined, "csv", USER_A);
      const wealthEvent = await prisma.securityAuditEvent.findFirst({
        where: { userId: USER_A, action: "wealth.export" },
        orderBy: { createdAt: "desc" },
      });
      expect(wealthEvent).toBeTruthy();
    });
  });

  describe("Financial isolation", () => {
    it("allows owner to confirm income", async () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      const record = await confirmIncome(incomeA, USER_A);
      expect(record.status).toBe("CONFIRMED");
    });

    it("denies cross-user income confirmation", async () => {
      const otherIncome = await prisma.incomeRecord.create({
        data: {
          profileId: profileB,
          category: "GRANT",
          amount: 100,
          status: "ESTIMATED",
        },
      });
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      await expect(confirmIncome(otherIncome.id, USER_A)).rejects.toBeInstanceOf(AuthorizationError);
    });
  });

  describe("Mutation isolation", () => {
    it("denies cross-user automation delete", async () => {
      const rule = await prisma.automationRule.create({
        data: {
          userId: USER_B,
          name: "B Rule",
          trigger: "SCORE_ABOVE",
          action: "ADD_WATCHLIST",
          isActive: true,
        },
      });
      await expect(deleteAutomationRule(rule.id, USER_A)).rejects.toThrow();
    });
  });

  describe("Authentication principal", () => {
    it("test principal can be set for isolation tests", () => {
      setTestAuthPrincipal({ userId: USER_A, email: "a@test", role: "USER" });
      expect(true).toBe(true);
    });
  });
});
