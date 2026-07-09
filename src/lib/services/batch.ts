import { prisma } from "@/lib/prisma";
import type { PipelineStage } from "@/generated/prisma/client";
import { updatePipelineStage } from "./opportunity";
import { recordTimelineEvent } from "./timeline";
import { setTags } from "./notes";
import { createReminder, offsetDueDate } from "./reminders";
import { calculateLootScore } from "@/lib/scoring";
import { opportunityToScoringInput } from "@/lib/actions/plan";
import { getActiveProfileForMatching } from "./profile";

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
  const profile = await getActiveProfileForMatching();
  const updated = [];
  for (const id of ids) {
    const opp = await prisma.opportunity.findUnique({ where: { id } });
    if (!opp) continue;
    const breakdown = calculateLootScore(opportunityToScoringInput(opp), profile);
    await prisma.opportunityScore.upsert({
      where: { opportunityId: id },
      create: {
        opportunityId: id,
        totalScore: breakdown.totalScore,
        valueScore: breakdown.valueScore,
        easeScore: breakdown.easeScore,
        legitimacyScore: breakdown.legitimacyScore,
        urgencyScore: breakdown.urgencyScore,
        matchScore: breakdown.matchScore,
        locationScore: breakdown.locationScore,
        businessRelevanceScore: breakdown.businessRelevanceScore,
        competitionScore: breakdown.competitionScore,
        paperworkScore: breakdown.paperworkScore,
        burdenScore: breakdown.burdenScore,
        upfrontScore: breakdown.upfrontScore,
        scamScore: breakdown.scamScore,
        repeatScore: breakdown.repeatScore,
        riskPenaltyTotal: breakdown.riskPenaltyTotal,
        scoreBand: breakdown.scoreBand,
        recommendedAction: breakdown.recommendedAction,
        explanation: breakdown.explanation,
        assumptions: JSON.stringify(breakdown.assumptions),
        missingData: JSON.stringify(breakdown.missingData),
        auditData: JSON.stringify(breakdown.audit),
      },
      update: {
        totalScore: breakdown.totalScore,
        valueScore: breakdown.valueScore,
        easeScore: breakdown.easeScore,
        scoreBand: breakdown.scoreBand,
        explanation: breakdown.explanation,
        auditData: JSON.stringify(breakdown.audit),
      },
    });
    await recordTimelineEvent(id, "SCORE_UPDATED", `Re-scored to ${breakdown.totalScore}/100`);
    updated.push(id);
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
