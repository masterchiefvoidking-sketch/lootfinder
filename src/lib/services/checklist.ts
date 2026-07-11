import { prisma } from "@/lib/prisma";
import { generateDefaultChecklist } from "@/lib/command-center/checklist";
import { recordTimelineEvent } from "./timeline";

export async function seedChecklistForOpportunity(opportunityId: string) {
  const existing = await prisma.checklistItem.count({ where: { opportunityId } });
  if (existing > 0) return;

  const items = generateDefaultChecklist();
  await prisma.checklistItem.createMany({
    data: items.map((item) => ({
      opportunityId,
      order: item.order,
      title: item.title,
    })),
  });
}

export async function getChecklist(opportunityId: string) {
  return prisma.checklistItem.findMany({
    where: { opportunityId },
    orderBy: { order: "asc" },
  });
}

export async function toggleChecklistItem(id: string, opportunityId: string) {
  const item = await prisma.checklistItem.findUnique({ where: { id } });
  if (!item) return null;
  const updated = await prisma.checklistItem.update({
    where: { id },
    data: { isCompleted: !item.isCompleted },
  });
  await recordTimelineEvent(
    opportunityId,
    "CHECKLIST_UPDATED",
    `${updated.isCompleted ? "Completed" : "Unchecked"}: ${updated.title}`
  );
  return updated;
}

export async function addChecklistItem(opportunityId: string, title: string) {
  const maxOrder = await prisma.checklistItem.aggregate({
    where: { opportunityId },
    _max: { order: true },
  });
  return prisma.checklistItem.create({
    data: {
      opportunityId,
      title,
      order: (maxOrder._max.order ?? 0) + 1,
    },
  });
}

export async function updateChecklistItem(id: string, title: string) {
  return prisma.checklistItem.update({ where: { id }, data: { title } });
}

export async function deleteChecklistItem(id: string, opportunityId: string) {
  const item = await prisma.checklistItem.delete({ where: { id } });
  await recordTimelineEvent(opportunityId, "CHECKLIST_UPDATED", `Removed checklist item: ${item.title}`);
  return item;
}
