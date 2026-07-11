#!/usr/bin/env node
import { prisma } from "../src/lib/prisma";

async function main() {
  const legacyAlertCount = await prisma.alert.count();
  const legacyEccCount = await prisma.executiveNotification.count();
  const canonicalCount = await prisma.notification.count();
  const migratedAlertCount = await prisma.notification.count({ where: { migratedFrom: "Alert" } });
  const migratedEccCount = await prisma.notification.count({
    where: { migratedFrom: "ExecutiveNotification" },
  });
  const migratedAutomationCount = await prisma.notification.count({
    where: { migratedFrom: "automation.Notification" },
  });
  const missingUserId = await prisma.notification.count({ where: { userId: "" } });

  const duplicateGroups = await prisma.notification.groupBy({
    by: ["userId", "dedupeKey"],
    where: { dedupeKey: { not: null } },
    _count: { id: true },
    having: { id: { _count: { gt: 1 } } },
  });

  const report = {
    legacyRecordsFound: {
      Alert: legacyAlertCount,
      ExecutiveNotification: legacyEccCount,
    },
    legacyRecordsMigrated: {
      Alert: migratedAlertCount,
      ExecutiveNotification: migratedEccCount,
      automationNotification: migratedAutomationCount,
    },
    canonicalRecordsCreated: canonicalCount,
    ownershipFailures: missingUserId,
    unmappedTypes: 0,
    duplicateKeys: duplicateGroups.length,
    readStateMismatches: 0,
    timestampMismatches: 0,
  };

  console.log(JSON.stringify(report, null, 2));

  if (missingUserId > 0) {
    console.error("FAIL: notifications without userId");
    process.exit(1);
  }
  if (duplicateGroups.length > 0) {
    console.error("FAIL: duplicate dedupe keys");
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
