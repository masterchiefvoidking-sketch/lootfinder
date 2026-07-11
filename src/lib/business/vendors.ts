import { prisma } from "@/lib/prisma";
import type { VendorType } from "@/generated/prisma/client";
import { requireProfileScope } from "@/lib/auth/profile-scope";

export async function listVendors(userId: string, profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.businessVendor.findMany({
    where: { userId, ...(pid ? { profileId: pid } : {}) },
    include: { promotions: { where: { isActive: true }, take: 5 } },
    orderBy: [{ isPreferred: "desc" }, { name: "asc" }],
  });
}

export async function createVendor(
  userId: string,
  data: {
    name: string;
    vendorType?: VendorType;
    trades?: string[];
    website?: string;
    isPreferred?: boolean;
    reliabilityEvidence?: string;
    profileId?: string | null;
  },
) {
  const { profileId } = await requireProfileScope(data.profileId);
  return prisma.businessVendor.create({
    data: {
      userId,
      profileId,
      name: data.name,
      vendorType: data.vendorType ?? "OTHER",
      trades: JSON.stringify(data.trades ?? []),
      website: data.website ?? "",
      isPreferred: data.isPreferred ?? false,
      reliabilityEvidence: data.reliabilityEvidence ?? "",
    },
  });
}

export async function addVendorPromotion(
  userId: string,
  data: {
    vendorId?: string;
    title: string;
    description?: string;
    valueEstimate?: number;
    evidenceUrl?: string;
    expiresAt?: Date;
  },
) {
  return prisma.vendorPromotion.create({
    data: {
      userId,
      vendorId: data.vendorId,
      title: data.title,
      description: data.description ?? "",
      valueEstimate: data.valueEstimate ?? 0,
      evidenceUrl: data.evidenceUrl ?? "",
      expiresAt: data.expiresAt,
    },
  });
}

export async function getVendorIntelligenceSummary(userId: string, profileId?: string | null) {
  const vendors = await listVendors(userId, profileId);
  const activePromotions = await prisma.vendorPromotion.count({
    where: { userId, isActive: true },
  });
  return {
    vendorCount: vendors.length,
    preferredCount: vendors.filter((v) => v.isPreferred).length,
    activePromotions,
    vendors: vendors.slice(0, 10),
  };
}
