import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  SEED_USER_ID,
  SEED_USER_EMAIL,
  SEED_USER_NAME,
  DEFAULT_SEED_PASSWORD,
} from "@/lib/auth/constants";

export async function ensureSeedUser(password = process.env.SEED_USER_PASSWORD ?? DEFAULT_SEED_PASSWORD) {
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { id: SEED_USER_ID },
    create: {
      id: SEED_USER_ID,
      email: SEED_USER_EMAIL,
      name: SEED_USER_NAME,
      passwordHash,
      role: "ADMIN",
    },
    update: {
      email: SEED_USER_EMAIL,
      name: SEED_USER_NAME,
      passwordHash,
    },
  });

  return user;
}

export async function assignOrphanDataToUser(userId: string) {
  await prisma.userProfile.updateMany({ where: { userId: { not: userId } }, data: {} });
  await prisma.userProfile.updateMany({ where: { userId: "" as never }, data: { userId } }).catch(() => undefined);

  const tables: Array<{ updateMany: (args: { where: { userId?: string | null }; data: { userId: string } }) => Promise<unknown> }> = [
    prisma.userProfile as never,
    prisma.opportunity as never,
    prisma.savedLoot as never,
    prisma.project as never,
    prisma.connector as never,
    prisma.automationRule as never,
    prisma.notification as never,
    prisma.importDraft as never,
    prisma.savedOpportunityFilter as never,
  ];

  for (const model of tables) {
    try {
      await model.updateMany({ where: { userId: null as never }, data: { userId } });
    } catch {
      // column may already be set
    }
  }

  await prisma.opportunity.updateMany({ where: {}, data: { userId } });
  await prisma.userProfile.updateMany({ where: {}, data: { userId } });
  await prisma.savedLoot.updateMany({
    where: {},
    data: { userId },
  });
  await prisma.project.updateMany({ where: {}, data: { userId } });
  await prisma.connector.updateMany({ where: {}, data: { userId } });
  await prisma.automationRule.updateMany({ where: {}, data: { userId } });
  await prisma.notification.updateMany({ where: {}, data: { userId } });
  await prisma.importDraft.updateMany({ where: {}, data: { userId } });
  await prisma.savedOpportunityFilter.updateMany({ where: {}, data: { userId } });

  const existingIntel = await prisma.intelligenceSettings.findUnique({ where: { userId } });
  if (!existingIntel) {
    const legacy = await prisma.intelligenceSettings.findFirst();
    if (legacy && legacy.userId !== userId) {
      await prisma.intelligenceSettings.delete({ where: { id: legacy.id } }).catch(() => undefined);
    }
    await prisma.intelligenceSettings.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  await prisma.learnedPreferences.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

  await prisma.automationSettings.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}
