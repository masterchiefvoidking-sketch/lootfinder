import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

vi.mock("@/lib/auth/scoping", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth/scoping")>();
  return {
    ...actual,
    resolveUserId: vi.fn(async () => "business-integration-user"),
  };
});

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createBundle, recalculateBundleTotals } from "@/lib/business/bundles";
import { createFieldCapture } from "@/lib/business/field-capture";
import { createVendor } from "@/lib/business/vendors";
import { getBusinessWealthDashboard } from "@/lib/business/dashboard";
import { syncCalendarFromOpportunities } from "@/lib/business/calendar";

const USER_ID = "business-integration-user";

async function ensureUser() {
  const passwordHash = await bcrypt.hash("testpass", 4);
  return prisma.user.upsert({
    where: { id: USER_ID },
    create: { id: USER_ID, email: "business@test.local", name: "Business Test", passwordHash, role: "USER" },
    update: {},
  });
}

describe("Business wealth integration", () => {
  let profileId: string;
  let opportunityId: string;

  beforeAll(async () => {
    await ensureUser();
    const profile = await prisma.userProfile.create({
      data: {
        userId: USER_ID,
        name: "Construction Co",
        profileType: "CONSTRUCTION_BUSINESS",
        isActive: true,
        location: "Austin, TX",
        trades: JSON.stringify(["roofing"]),
      },
    });
    profileId = profile.id;

    const opp = await prisma.opportunity.create({
      data: {
        userId: USER_ID,
        title: "Municipal RFP — Roofing",
        category: "BUSINESS_FUNDING",
        summary: "City roofing contract bid notice",
        estimatedValue: 75000,
        effortLevel: "MEDIUM",
        deadline: new Date(Date.now() + 21 * 86400000),
      },
    });
    opportunityId = opp.id;
  });

  afterAll(async () => {
    await prisma.opportunityBundleItem.deleteMany({ where: { bundle: { userId: USER_ID } } });
    await prisma.opportunityBundle.deleteMany({ where: { userId: USER_ID } });
    await prisma.fieldCapture.deleteMany({ where: { userId: USER_ID } });
    await prisma.businessCalendarEntry.deleteMany({ where: { userId: USER_ID } });
    await prisma.vendorPromotion.deleteMany({ where: { userId: USER_ID } });
    await prisma.businessVendor.deleteMany({ where: { userId: USER_ID } });
    await prisma.opportunity.deleteMany({ where: { userId: USER_ID } });
    await prisma.userProfile.deleteMany({ where: { userId: USER_ID } });
    await prisma.user.deleteMany({ where: { id: USER_ID } });
  });

  it("creates vendor with evidence-backed profile", async () => {
    const vendor = await createVendor(USER_ID, {
      name: "ABC Supply",
      reliabilityEvidence: "On-time delivery 12/12 orders in 2025",
      profileId,
    });
    expect(vendor.name).toBe("ABC Supply");
    expect(vendor.reliabilityEvidence).toContain("On-time");
  });

  it("creates bundle linked to opportunity and recalculates totals", async () => {
    const bundle = await createBundle(USER_ID, {
      name: "Roof replacement stack",
      profileId,
      items: [{ opportunityId, role: "GRANT", valueEstimate: 5000 }],
    });
    expect(bundle.totalValueEstimate).toBe(5000);

    const updated = await recalculateBundleTotals(bundle.id, USER_ID);
    expect(updated.totalValueEstimate).toBeGreaterThanOrEqual(5000);
  });

  it("field capture creates opportunity when requested", async () => {
    const { opportunityId: createdId } = await createFieldCapture(USER_ID, {
      captureType: "REBATE_FLYER",
      title: "Utility siding rebate",
      notes: "20% off insulation upgrade",
      profileId,
      createOpportunity: true,
    });
    expect(createdId).toBeTruthy();
  });

  it("syncs calendar from opportunity deadlines", async () => {
    const result = await syncCalendarFromOpportunities(USER_ID, profileId);
    expect(result.total).toBeGreaterThan(0);
  });

  it("business dashboard aggregates canonical data", async () => {
    const dash = await getBusinessWealthDashboard(USER_ID, profileId);
    expect(dash.version).toBe("business-wealth-v1");
    expect(dash.domains).toHaveLength(13);
    expect(dash.vendors.vendorCount).toBeGreaterThanOrEqual(1);
  });
});
