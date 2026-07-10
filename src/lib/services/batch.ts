import { prisma } from "@/lib/prisma";
import type { PipelineStage } from "@/generated/prisma/client";
import { updatePipelineStage } from "./opportunity";
import { recordTimelineEvent } from "./timeline";
import { setTags } from "./notes";
import { createReminder, offsetDueDate } from "./reminders";
import { refreshOpportunityScore } from "./automation";

export async function batchUpdateStage(ids: string[], status: PipelineStage) {
  const results = [];
  for (const id of ids) {
    results.push(await updatePipelineStage(id, status, `Batch status change to ${status}`));
  }
  return results;
}

export async function batchArchive(ids: string[]) {
  return batchUpdateStage(ids, "ARCHIVED");
}

export async function batchDelete(ids: string[]) {
  if (ids.length === 0) return { count: 0 };
  return prisma.opportunity.deleteMany({ where: { id: { in: ids } } });
}

export async function batchRescore(ids: string[]) {
  const updated = [];
  for (const id of ids) {
    const result = await refreshOpportunityScore(id, "MANUAL");
    if (result) updated.push(id);
  }
  return updated;
}

export async function batchAssignTags(ids: string[], tags: string[]) {
  for (const id of ids) {
    const existing = await prisma.opportunityTag.findMany({ where: { opportunityId: id } });
    const merged = [...new Set([...existing.map((t) => t.name), ...tags.map((t) => t.toLowerCase())])];
    await setTags(id, merged);
  }
}

export async function batchCreateReminder(ids: string[], days = 3) {
  const dueAt = offsetDueDate(days);
  for (const id of ids) {
    const opp = await prisma.opportunity.findUnique({ where: { id }, select: { title: true } });
    if (!opp) continue;
    await createReminder({
      opportunityId: id,
      title: `Follow up: ${opp.title}`,
      dueAt,
    });
  }
}

export async function exportOpportunities(ids: string[]) {
  return prisma.opportunity.findMany({
    where: { id: { in: ids } },
    include: { score: true, savedLoot: true, source: true, tags: true },
  });
}
