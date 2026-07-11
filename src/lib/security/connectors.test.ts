import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createConnectorInstallation,
  executeConnector,
  getConnectorHealth,
  deleteConnectorInstallation,
} from "@/lib/connectors/service";
import { AuthorizationError } from "@/lib/auth/authorization";
import { ConnectorComplianceError } from "@/lib/connectors/catalog";

const USER_A = "connector-test-a";
const USER_B = "connector-test-b";

async function createUser(id: string, email: string) {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id },
    create: { id, email, name: email, passwordHash, role: "USER" },
    update: { email, passwordHash },
  });
}

describe("connector ownership", () => {
  let installationA: string;

  beforeAll(async () => {
    await createUser(USER_A, "conn-a@test.local");
    await createUser(USER_B, "conn-b@test.local");
    const inst = await createConnectorInstallation(USER_A, "manual.opportunity.csv", {
      displayName: "My CSV",
    });
    installationA = inst.id;
  });

  afterAll(async () => {
    await prisma.connectorExecution.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.connector.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
  });

  it("scopes installation to owner", async () => {
    const row = await prisma.connector.findFirst({ where: { id: installationA, userId: USER_A } });
    expect(row?.connectorKey).toBe("manual.opportunity.csv");
    const cross = await prisma.connector.findFirst({ where: { id: installationA, userId: USER_B } });
    expect(cross).toBeNull();
  });

  it("blocks cross-user execution", async () => {
    await expect(
      executeConnector(USER_B, installationA, { executionType: "MANUAL_SYNC" }),
    ).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("executes manual csv with compliance", async () => {
    const csv = "title,category\nTest Grant,GRANTS\n";
    const exec = await executeConnector(USER_A, installationA, {
      executionType: "IMPORT",
      fileName: "test.csv",
      fileContent: csv,
    });
    expect(exec.status).toBe("COMPLETED");
    expect(exec.recordsImported).toBeGreaterThan(0);
  });

  it("reports mock health truthfully", async () => {
    const mock = await createConnectorInstallation(USER_A, "google.calendar.events");
    const health = await getConnectorHealth(USER_A, mock.id);
    expect(health.status).toBe("MOCK");
    expect(health.reasons[0]).toMatch(/Mock/i);
    await deleteConnectorInstallation(USER_A, mock.id);
  });

  it("blocks prohibited connector install", async () => {
    await expect(
      createConnectorInstallation(USER_A, "blocked.web.scraper"),
    ).rejects.toBeInstanceOf(ConnectorComplianceError);
  });
});
