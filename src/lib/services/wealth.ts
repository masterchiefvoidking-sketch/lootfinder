import { prisma } from "@/lib/prisma";
import type {
  IncomeCategory,
  SavingsCategory,
  AssetType,
  ValueStatus,
  WealthGoalType,
  AchievementType,
  TimelinePeriod,
} from "@/generated/prisma/client";
import {
  calculateROI,
  aggregateTimeline,
  checkAchievements,
  computeWealthGoalProgress,
  DEFAULT_WEALTH_GOALS,
  buildAttributionChain,
  estimateOpportunityCost,
  rankOpportunities,
  rankSourcesByValue,
  rankCategoriesByValue,
  buildExportData,
  toCSV,
  toTaxReadySummary,
  incomeRow,
  savingsRow,
  type ROIMetrics,
  type WealthDashboardData,
  type AttributionChain,
  type TimelineBucket,
} from "@/lib/wealth";
import { requireProfileScope, whereProfileOwned } from "@/lib/auth/profile-scope";
import { assertIncomeRecordOwned, assertOpportunityOwned } from "@/lib/auth/ownership";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import { resolveUserId } from "@/lib/auth/scoping";
import { EFFORT_TIME_MINUTES } from "@/lib/command-center/constants";

export async function recordIncome(data: {
  opportunityId?: string;
  profileId?: string;
  category: IncomeCategory;
  amount: number;
  status?: ValueStatus;
  sourceName?: string;
  submissionDate?: Date;
  approvalDate?: Date;
  paymentDate?: Date;
  notes?: string;
}) {
  const { userId, profileId } = await requireProfileScope(data.profileId);
  if (data.opportunityId) {
    await assertOpportunityOwned(userId, data.opportunityId);
  }
  const record = await prisma.incomeRecord.create({
    data: {
      profileId,
      opportunityId: data.opportunityId,
      category: data.category,
      amount: data.amount,
      status: data.status ?? "ESTIMATED",
      sourceName: data.sourceName ?? "",
      submissionDate: data.submissionDate,
      approvalDate: data.approvalDate,
      paymentDate: data.paymentDate,
      notes: data.notes ?? "",
    },
  });

  await prisma.financialEvent.create({
    data: {
      profileId,
      opportunityId: data.opportunityId,
      eventType: "income",
      category: data.category,
      amount: data.amount,
      status: data.status ?? "ESTIMATED",
      description: `Income: ${data.category}`,
      eventDate: data.paymentDate ?? new Date(),
    },
  });

  await refreshWealthSnapshot(profileId);
  return record;
}

export async function recordSavings(data: {
  opportunityId?: string;
  profileId?: string;
  category: SavingsCategory;
  amount: number;
  status?: ValueStatus;
  description?: string;
  redeemedAt?: Date;
}) {
  const { userId, profileId } = await requireProfileScope(data.profileId);
  if (data.opportunityId) {
    await assertOpportunityOwned(userId, data.opportunityId);
  }
  const record = await prisma.savingsRecord.create({
    data: {
      profileId,
      opportunityId: data.opportunityId,
      category: data.category,
      amount: data.amount,
      status: data.status ?? "ESTIMATED",
      description: data.description ?? "",
      redeemedAt: data.redeemedAt,
    },
  });

  await prisma.financialEvent.create({
    data: {
      profileId,
      opportunityId: data.opportunityId,
      eventType: "savings",
      category: data.category,
      amount: data.amount,
      status: data.status ?? "ESTIMATED",
      description: data.description ?? `Savings: ${data.category}`,
      eventDate: data.redeemedAt ?? new Date(),
    },
  });

  await refreshWealthSnapshot(profileId);
  return record;
}

export async function recordAsset(data: {
  opportunityId?: string;
  profileId?: string;
  assetType: AssetType;
  name: string;
  estimatedMarketValue: number;
  purchasePrice?: number;
  estimatedSavings?: number;
  status?: ValueStatus;
  acquisitionDate?: Date;
}) {
  const { userId, profileId } = await requireProfileScope(data.profileId);
  if (data.opportunityId) {
    await assertOpportunityOwned(userId, data.opportunityId);
  }
  return prisma.assetRecord.create({
    data: {
      profileId,
      opportunityId: data.opportunityId,
      assetType: data.assetType,
      name: data.name,
      estimatedMarketValue: data.estimatedMarketValue,
      purchasePrice: data.purchasePrice ?? 0,
      estimatedSavings: data.estimatedSavings ?? data.estimatedMarketValue - (data.purchasePrice ?? 0),
      status: data.status ?? "ESTIMATED",
      acquisitionDate: data.acquisitionDate ?? new Date(),
    },
  });
}

export async function confirmIncome(id: string, userId: string, paymentDate?: Date) {
  await assertIncomeRecordOwned(userId, id);
  const record = await prisma.incomeRecord.update({
    where: { id },
    data: { status: "CONFIRMED", paymentDate: paymentDate ?? new Date() },
  });
  await refreshWealthSnapshot(record.profileId);
  await checkAndUnlockAchievements(record.profileId);
  await auditSensitiveMutation(userId, "financial", "income.confirm", "IncomeRecord", id);
  return record;
}

export async function getROIMetrics(profileId?: string | null): Promise<ROIMetrics> {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const profileWhere = whereProfileOwned(pid);

  const [income, savings, outcomes, opportunities, timeline] = await Promise.all([
    prisma.incomeRecord.findMany({ where: profileWhere }),
    prisma.savingsRecord.findMany({ where: profileWhere }),
    prisma.opportunityOutcome.findMany({
      where: { opportunity: { userId } },
      include: { opportunity: true },
    }),
    prisma.opportunity.findMany({
      where: { userId },
      include: { savedLoot: true, score: true, source: true },
    }),
    prisma.timelineEvent.findMany({
      where: { type: { in: ["APPLICATION_SUBMITTED", "WON"] }, opportunity: { userId } },
    }),
  ]);

  const earned = income.map((i) => ({ amount: i.amount, status: i.status }));
  const saved = savings.map((s) => ({ amount: s.amount, status: s.status }));

  const hours = outcomes.reduce((sum, o) => sum + (o.timeInvestedMinutes ?? 0), 0) / 60;
  const invested = opportunities.reduce((s, o) => s + o.upfrontCost, 0);

  const submitted = timeline.filter((t) => t.type === "APPLICATION_SUBMITTED").length;
  const won = opportunities.filter((o) => o.savedLoot?.status === "WON").length;

  return calculateROI(earned, saved, invested, hours, { submitted, won, lost: 0 });
}

export async function getWealthDashboard(profileId?: string): Promise<WealthDashboardData> {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const metrics = await getROIMetrics(pid);
  const profileWhere = whereProfileOwned(pid);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);

  const [income, savings, opportunities, outcomes, analyses] = await Promise.all([
    prisma.incomeRecord.findMany({ where: profileWhere, include: { opportunity: { include: { source: true } } } }),
    prisma.savingsRecord.findMany({ where: profileWhere, include: { opportunity: { include: { source: true } } } }),
    prisma.opportunity.findMany({
      where: { userId },
      include: { savedLoot: true, score: true, source: true, outcomes: true },
    }),
    prisma.opportunityOutcome.findMany({ where: { opportunity: { userId } }, include: { opportunity: true } }),
    prisma.opportunityAnalysis.findMany({ where: { opportunity: { userId } }, orderBy: { createdAt: "desc" } }),
  ]);

  const sumInRange = (records: { amount: number; createdAt: Date; status: string }[], start: Date) => ({
    earned: records.filter((r) => r.createdAt >= start).reduce((s, r) => s + r.amount, 0),
    saved: 0,
    confirmed: records.filter((r) => r.createdAt >= start && r.status === "CONFIRMED").reduce((s, r) => s + r.amount, 0),
  });

  const monthIncome = income.filter((i) => i.createdAt >= monthStart);
  const yearIncome = income.filter((i) => i.createdAt >= yearStart);
  const monthSavings = savings.filter((s) => s.createdAt >= monthStart);
  const yearSavings = savings.filter((s) => s.createdAt >= yearStart);

  const thisMonth = {
    earned: monthIncome.reduce((s, i) => s + i.amount, 0),
    saved: monthSavings.reduce((s, r) => s + r.amount, 0),
    confirmed: [...monthIncome, ...monthSavings].filter((r) => r.status === "CONFIRMED").reduce((s, r) => s + r.amount, 0),
  };
  const thisYear = {
    earned: yearIncome.reduce((s, i) => s + i.amount, 0),
    saved: yearSavings.reduce((s, r) => s + r.amount, 0),
    confirmed: [...yearIncome, ...yearSavings].filter((r) => r.status === "CONFIRMED").reduce((s, r) => s + r.amount, 0),
  };

  const pendingApplications = opportunities.filter(
    (o) => o.savedLoot && ["APPLYING", "WAITING", "RESEARCHING"].includes(o.savedLoot.status)
  ).length;

  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);
  const upcomingDeadlines = opportunities.filter(
    (o) => o.deadline && o.deadline >= now && o.deadline <= weekEnd
  ).length;

  const legendaryLootCaptured = opportunities.filter((o) => (o.score?.totalScore ?? 0) >= 90 && o.savedLoot?.status === "WON").length;

  const catMap = new Map<string, { value: number; confirmed: number }>();
  for (const i of income) {
    const cat = i.opportunity?.category ?? i.category;
    const e = catMap.get(cat) ?? { value: 0, confirmed: 0 };
    e.value += i.amount;
    if (i.status === "CONFIRMED") e.confirmed += i.amount;
    catMap.set(cat, e);
  }
  for (const s of savings) {
    const cat = s.opportunity?.category ?? s.category;
    const e = catMap.get(cat) ?? { value: 0, confirmed: 0 };
    e.value += s.amount;
    if (s.status === "CONFIRMED") e.confirmed += s.amount;
    catMap.set(cat, e);
  }

  const srcMap = new Map<string, { name: string; value: number; confirmed: number }>();
  for (const i of income) {
    const sid = i.opportunity?.sourceId ?? "unknown";
    const name = i.opportunity?.source?.name ?? i.sourceName ?? "Unknown";
    const e = srcMap.get(sid) ?? { name, value: 0, confirmed: 0 };
    e.value += i.amount;
    if (i.status === "CONFIRMED") e.confirmed += i.amount;
    srcMap.set(sid, e);
  }

  const abandoned = opportunities
    .filter((o) => o.savedLoot && ["LOST", "ARCHIVED", "INTERESTED"].includes(o.savedLoot.status))
    .map((o) => ({
      estimatedValue: o.estimatedValue,
      timeInvestedMinutes: EFFORT_TIME_MINUTES[o.effortLevel] ?? 60,
      status: o.savedLoot!.status,
      deadlineMissed: o.deadline ? o.deadline < now : false,
    }));

  const analysisMap = new Map(analyses.map((a) => [a.opportunityId, a.confidenceScore]));

  const rankable = opportunities
    .filter((o) => o.savedLoot?.status === "WON" || outcomes.some((oc) => oc.opportunityId === o.id))
    .map((o) => {
      const confirmed = outcomes.find((oc) => oc.opportunityId === o.id)?.valueCaptured ?? 0;
      const hours = (outcomes.find((oc) => oc.opportunityId === o.id)?.timeInvestedMinutes ?? EFFORT_TIME_MINUTES[o.effortLevel] ?? 60) / 60;
      return {
        id: o.id,
        title: o.title,
        estimatedValue: o.estimatedValue,
        confirmedValue: confirmed,
        hoursInvested: hours,
        effortLevel: o.effortLevel,
        roi: hours > 0 ? Math.round((confirmed || o.estimatedValue) / hours) : 0,
        sourceName: o.source?.name,
        category: o.category,
        confidenceScore: analysisMap.get(o.id),
      };
    });

  const oppRankings = rankOpportunities(rankable);

  return {
    metrics,
    thisMonth,
    thisYear,
    pendingApplications,
    upcomingDeadlines,
    legendaryLootCaptured,
    topCategories: [...catMap.entries()].map(([category, v]) => ({ category, ...v })).sort((a, b) => b.confirmed - a.confirmed).slice(0, 5),
    topSources: [...srcMap.entries()].map(([sourceId, v]) => ({ sourceId, ...v })).sort((a, b) => b.confirmed - a.confirmed).slice(0, 5),
    opportunityCost: estimateOpportunityCost(abandoned),
    rankings: {
      highestValue: oppRankings.highestValue,
      highestRoi: oppRankings.highestRoi,
      lowestEffort: oppRankings.lowestEffort,
      bestSource: rankSourcesByValue([...srcMap.entries()].map(([sourceId, v]) => ({ sourceId, ...v }))),
      bestCategory: rankCategoriesByValue([...catMap.entries()].map(([category, v]) => ({ category, ...v }))),
    },
  };
}

export async function getValueTimeline(period: TimelinePeriod = "MONTHLY", profileId?: string): Promise<TimelineBucket[]> {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const profileWhere = whereProfileOwned(pid);

  const [income, savings, outcomes, opportunities] = await Promise.all([
    prisma.incomeRecord.findMany({ where: profileWhere }),
    prisma.savingsRecord.findMany({ where: profileWhere }),
    prisma.opportunityOutcome.findMany({ where: { opportunity: { userId } }, include: { opportunity: true } }),
    prisma.opportunity.findMany({ where: { userId }, select: { estimatedValue: true, createdAt: true } }),
  ]);

  const events = [
    ...income.map((i) => ({
      date: i.paymentDate ?? i.createdAt,
      amount: i.amount,
      status: i.status as "ESTIMATED" | "EXPECTED" | "CONFIRMED",
      type: "earned" as const,
    })),
    ...savings.map((s) => ({
      date: s.redeemedAt ?? s.createdAt,
      amount: s.amount,
      status: s.status as "ESTIMATED" | "EXPECTED" | "CONFIRMED",
      type: "saved" as const,
    })),
    ...opportunities.map((o) => ({
      date: o.createdAt,
      amount: o.estimatedValue,
      status: "ESTIMATED" as const,
      type: "found" as const,
    })),
    ...outcomes.filter((o) => o.valueCaptured).map((o) => ({
      date: o.createdAt,
      amount: o.valueCaptured!,
      status: "CONFIRMED" as const,
      type: "claimed" as const,
    })),
    ...outcomes.map((o) => ({
      date: o.createdAt,
      amount: (o.timeInvestedMinutes ?? 0) / 60,
      status: "CONFIRMED" as const,
      type: "hours" as const,
    })),
  ];

  return aggregateTimeline(events, period);
}

export async function getAttributionChains(profileId?: string): Promise<AttributionChain[]> {
  const { profileId: pid } = await requireProfileScope(profileId);
  const profileWhere = whereProfileOwned(pid);

  const [income, savings] = await Promise.all([
    prisma.incomeRecord.findMany({
      where: profileWhere,
      include: { opportunity: { include: { source: true } }, evidence: true },
    }),
    prisma.savingsRecord.findMany({
      where: profileWhere,
      include: { opportunity: { include: { source: true } }, evidence: true },
    }),
  ]);

  const chains: AttributionChain[] = [];

  for (const i of income) {
    chains.push(
      buildAttributionChain({
        opportunityId: i.opportunityId ?? i.id,
        opportunityTitle: i.opportunity?.title ?? i.sourceName,
        amount: i.amount,
        status: i.status,
        sourceName: i.opportunity?.source?.name ?? i.sourceName,
        category: i.category,
        submissionDate: i.submissionDate,
        approvalDate: i.approvalDate,
        paymentDate: i.paymentDate,
        evidenceCount: i.evidence.length,
        type: "income",
      })
    );
  }

  for (const s of savings) {
    chains.push(
      buildAttributionChain({
        opportunityId: s.opportunityId ?? s.id,
        opportunityTitle: s.opportunity?.title ?? s.description,
        amount: s.amount,
        status: s.status,
        sourceName: s.opportunity?.source?.name ?? null,
        category: s.category,
        paymentDate: s.redeemedAt,
        evidenceCount: s.evidence.length,
        type: "savings",
      })
    );
  }

  return chains.sort((a, b) => b.amount - a.amount);
}

export async function refreshWealthSnapshot(profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const metrics = await getROIMetrics(pid);
  const assets = await prisma.assetRecord.aggregate({
    where: whereProfileOwned(pid),
    _sum: { estimatedMarketValue: true },
  });

  await prisma.portfolioSnapshot.create({
    data: {
      profileId: pid,
      period: "MONTHLY",
      lifetimeValue: metrics.lifetimeValue,
      moneyEarned: metrics.moneyEarned,
      moneySaved: metrics.moneySaved,
      assetsValue: assets._sum.estimatedMarketValue ?? 0,
      confirmedValue: metrics.lifetimeValueConfirmed,
      estimatedValue: metrics.lifetimeValue - metrics.lifetimeValueConfirmed,
      hoursInvested: metrics.hoursInvested,
      snapshotData: JSON.stringify(metrics),
    },
  });

  await prisma.rOIHistory.create({
    data: {
      profileId: pid,
      period: "MONTHLY",
      estimatedRoi: metrics.estimatedRoi,
      confirmedRoi: metrics.confirmedRoi,
      estimatedSavings: metrics.estimatedSavings,
      confirmedSavings: metrics.confirmedSavings,
      moneyEarned: metrics.moneyEarned,
      moneyInvested: metrics.moneyInvested,
      hoursInvested: metrics.hoursInvested,
      applicationsSubmitted: metrics.applicationsSubmitted,
      applicationsWon: metrics.applicationsWon,
      approvalRate: metrics.approvalRate,
      returnPerHour: metrics.returnPerHour,
      snapshotData: JSON.stringify(metrics),
    },
  });

  return metrics;
}

export async function checkAndUnlockAchievements(profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const metrics = await getROIMetrics(pid);
  const existing = await prisma.achievement.findMany({
    where: whereProfileOwned(pid),
    select: { type: true },
  });

  const income = await prisma.incomeRecord.findMany({
    where: { ...whereProfileOwned(pid), category: "GRANT", status: "CONFIRMED" },
    take: 1,
  });

  const unlocks = checkAchievements(
    metrics,
    existing.map((e) => e.type),
    { grantWon: income.length > 0, highestSingleValue: metrics.averageOpportunityValue, bestReturnPerHour: metrics.returnPerHour }
  );

  for (const u of unlocks) {
    await prisma.achievement.create({
      data: {
        profileId: pid,
        type: u.type,
        title: u.title,
        description: u.description,
        valueAtUnlock: u.valueAtUnlock,
      },
    }).catch(() => {/* duplicate */});
  }

  return unlocks;
}

export async function seedWealthGoalsIfEmpty(profileId?: string) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const count = await prisma.wealthGoal.count({ where: whereProfileOwned(pid) });
  if (count > 0) return;

  for (const g of DEFAULT_WEALTH_GOALS) {
    await prisma.wealthGoal.create({
      data: { profileId: pid, goalType: g.goalType, title: g.title, targetValue: g.targetValue },
    });
  }
}

export async function getWealthGoals(profileId?: string) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const profileWhere = whereProfileOwned(pid);
  const goals = await prisma.wealthGoal.findMany({
    where: { ...profileWhere, isActive: true },
  });

  const metrics = await getROIMetrics(pid);
  const grantsWon = await prisma.incomeRecord.count({
    where: { ...profileWhere, category: "GRANT", status: "CONFIRMED" },
  });
  const assets = await prisma.assetRecord.count({ where: profileWhere });
  const utilitySavings = await prisma.savingsRecord.aggregate({
    where: { ...profileWhere, category: { in: ["UTILITY_INCENTIVE", "ENERGY_REBATE"] } },
    _sum: { amount: true },
  });

  const ctx = {
    moneySavedConfirmed: metrics.moneySavedConfirmed,
    moneyEarnedConfirmed: metrics.moneyEarnedConfirmed,
    grantsWon,
    applicationsCompleted: metrics.applicationsWon,
    assetsAcquired: assets,
    utilitySavings: utilitySavings._sum.amount ?? 0,
  };

  return goals.map((g) => {
    const progress = computeWealthGoalProgress(g, ctx);
    return { ...g, ...progress, percent: progress.percent };
  });
}

export async function getAchievements(profileId?: string) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.achievement.findMany({
    where: whereProfileOwned(pid),
    orderBy: { unlockedAt: "desc" },
  });
}

export async function generateWealthExport(
  profileId: string | undefined,
  format: "csv" | "tax",
  userId: string,
) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const profileWhere = whereProfileOwned(pid);
  const profile = await prisma.userProfile.findUnique({
    where: { id: pid },
    select: { name: true },
  });
  const [metrics, income, savings, assets, attribution, timeline] = await Promise.all([
    getROIMetrics(pid),
    prisma.incomeRecord.findMany({ where: profileWhere, include: { opportunity: true } }),
    prisma.savingsRecord.findMany({ where: profileWhere, include: { opportunity: true } }),
    prisma.assetRecord.findMany({ where: profileWhere }),
    getAttributionChains(pid),
    getValueTimeline("MONTHLY", pid),
  ]);

  await auditSensitiveMutation(userId, "export", "wealth.export", "UserProfile", pid, { format });

  const data = buildExportData({
    generatedAt: new Date().toISOString(),
    profileName: profile?.name,
    metrics,
    income: income.map((i) => incomeRow(i.category, i.amount, i.status, i.paymentDate ?? i.createdAt, i.opportunity?.title)),
    savings: savings.map((s) => savingsRow(s.category, s.amount, s.status, s.redeemedAt ?? s.createdAt, s.opportunity?.title)),
    assets: assets.map((a) => ({
      name: a.name,
      type: a.assetType,
      marketValue: a.estimatedMarketValue,
      savings: a.estimatedSavings,
      status: a.status,
    })),
    attribution,
    timeline,
  });

  return format === "tax" ? toTaxReadySummary(data) : toCSV(data);
}

export async function syncFromOpportunityOutcome(opportunityId: string, actorUserId?: string) {
  const userId = actorUserId ?? (await resolveUserId());
  await assertOpportunityOwned(userId, opportunityId);
  const outcome = await prisma.opportunityOutcome.findFirst({
    where: { opportunityId, opportunity: { userId } },
    orderBy: { createdAt: "desc" },
    include: { opportunity: { include: { source: true } } },
  });
  if (!outcome || !outcome.valueCaptured) return null;

  const opp = outcome.opportunity;
  const isSavings = ["REBATES", "TAX_CREDITS", "DISCOUNTS", "FREEBIES"].includes(opp.category);
  const status: ValueStatus =
    ["APPROVED", "COMPLETED", "REDEEMED", "PURCHASED"].includes(outcome.outcome) ? "CONFIRMED" : "EXPECTED";

  if (isSavings) {
    return recordSavings({
      opportunityId,
      category: opp.category === "REBATES" ? "ENERGY_REBATE" : "OTHER",
      amount: outcome.valueCaptured,
      status,
      description: `${opp.title} - ${outcome.outcome}`,
      redeemedAt: status === "CONFIRMED" ? outcome.createdAt : undefined,
    });
  }

  const incomeCategory: IncomeCategory =
    opp.category === "GRANTS" ? "GRANT" :
    opp.category === "LOANS" || opp.category === "BUSINESS_FUNDING" ? "BUSINESS_INCENTIVE" :
    "OTHER";

  return recordIncome({
    opportunityId,
    category: incomeCategory,
    amount: outcome.valueCaptured,
    status,
    sourceName: opp.source?.name,
    paymentDate: status === "CONFIRMED" ? outcome.createdAt : undefined,
  });
}

export async function seedWealthFromExistingData() {
  // SECURITY_SCOPE: seed-bootstrap — assigns wealth records to active session profile during db:seed
  const outcomes = await prisma.opportunityOutcome.findMany({
    where: { valueCaptured: { gt: 0 } },
    include: { opportunity: true },
  });

  const existingIncome = await prisma.incomeRecord.count();
  if (existingIncome > 0) return;

  for (const o of outcomes) {
    await syncFromOpportunityOutcome(o.opportunityId);
  }

  const won = await prisma.opportunity.findMany({
    // SECURITY_SCOPE: seed-bootstrap
    where: { savedLoot: { status: "WON" } },
    include: { source: true },
  });

  for (const opp of won) {
    const hasRecord = await prisma.incomeRecord.findFirst({
      where: { opportunityId: opp.id, opportunity: { userId: opp.userId } },
    });
    if (!hasRecord) {
      await recordIncome({
        opportunityId: opp.id,
        category: opp.category === "GRANTS" ? "GRANT" : "OTHER",
        amount: opp.estimatedValue,
        status: "ESTIMATED",
        sourceName: opp.source?.name,
      });
    }
  }

  await seedWealthGoalsIfEmpty();
  await refreshWealthSnapshot();
  await checkAndUnlockAchievements();
}
