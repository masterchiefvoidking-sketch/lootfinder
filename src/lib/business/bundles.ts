import { prisma } from "@/lib/prisma";
import type { BundleItemRole } from "@/generated/prisma/client";
import { assertOpportunityOwned } from "@/lib/auth/ownership";
import { requireProfileScope } from "@/lib/auth/profile-scope";

export async function listBundles(userId: string, profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.opportunityBundle.findMany({
    where: { userId, ...(pid ? { profileId: pid } : {}) },
    include: {
      items: { include: { opportunity: { select: { id: true, title: true, estimatedValue: true } }, promotion: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createBundle(
  userId: string,
  data: {
    name: string;
    description?: string;
    projectId?: string;
    playbookSlug?: string;
    profileId?: string | null;
    items?: Array<{
      opportunityId?: string;
      promotionId?: string;
      role: BundleItemRole;
      label?: string;
      valueEstimate?: number;
    }>;
  },
) {
  const { profileId } = await requireProfileScope(data.profileId);
  if (data.projectId) {
    await prisma.project.findFirstOrThrow({ where: { id: data.projectId, userId } });
  }
  for (const item of data.items ?? []) {
    if (item.opportunityId) await assertOpportunityOwned(userId, item.opportunityId);
  }

  const totalValue = (data.items ?? []).reduce((s, i) => s + (i.valueEstimate ?? 0), 0);

  return prisma.opportunityBundle.create({
    data: {
      userId,
      profileId,
      projectId: data.projectId,
      name: data.name,
      description: data.description ?? "",
      playbookSlug: data.playbookSlug ?? "",
      totalValueEstimate: totalValue,
      totalSavingsEstimate: totalValue,
      items: {
        create: (data.items ?? []).map((item, idx) => ({
          opportunityId: item.opportunityId,
          promotionId: item.promotionId,
          role: item.role,
          label: item.label ?? "",
          valueEstimate: item.valueEstimate ?? 0,
          sortOrder: idx,
        })),
      },
    },
    include: { items: true },
  });
}

export async function recalculateBundleTotals(bundleId: string, userId: string) {
  const bundle = await prisma.opportunityBundle.findFirstOrThrow({
    where: { id: bundleId, userId },
    include: { items: { include: { opportunity: true } } },
  });
  const total = bundle.items.reduce(
    (s, i) => s + (i.valueEstimate || i.opportunity?.estimatedValue || 0),
    0,
  );
  return prisma.opportunityBundle.update({
    where: { id: bundleId },
    data: { totalValueEstimate: total, totalSavingsEstimate: total },
  });
}
