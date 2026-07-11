import { prisma } from "@/lib/prisma";
import type {
  ExecutiveWidgetType,
  ExecutiveReportType,
  ExecutiveNotificationPriority,
  Prisma,
} from "@/generated/prisma/client";
import { getCommandCenterStats, estimateTimeMinutes } from "./command-center";
import { resolveUserId } from "@/lib/auth/scoping";
import { requireProfileScope, whereProfileOwned } from "@/lib/auth/profile-scope";
import { getActiveProfileForMatching } from "./profile";
import { getDueDashboardReminders } from "./reminders";
import { getWealthDashboard, getWealthGoals } from "./wealth";
import { getAutomationDashboard, getPendingApprovals } from "./automation";
import { listActiveNotifications, dismissNotification as dismissCanonicalNotification, snoozeNotification as snoozeCanonicalNotification } from "@/lib/notifications";
import { getPlannerDashboard } from "./planner";
import { getMarketplaceDashboard } from "./marketplace";
import { getVaultDashboard } from "./vault";
import { getGoals } from "./intelligence";
import { calculateProfileMatch, opportunityToMatchingInput } from "@/lib/matching";
import {
  computePriorityScore,
  rankByPriority,
  generateDailyBrief,
  generateWeeklyReport,
  summarizeBrief,
  aggregateTimeline,
  filterTimeline,
  rankRisks,
  buildFinancialSnapshot,
  searchExecutive,
  mergeWidgetLayout,
  formatReportAsMarkdown,
  formatReportAsCsv,
  DEFAULT_WIDGETS,
  type WidgetConfig,
  type DailyBrief,
  type WeeklyReport,
  type TimelineEvent,
  type FinancialSnapshot,
  type RiskItem,
  type DecisionItem,
  type FeedItem,
  type SearchResult,
  type PriorityResult,
  type BriefItem,
} from "@/lib/ecc";

function daysUntil(date: Date | null | undefined): number | null {
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}

function widgetConfigFromDb(
  widgets: Array<{
    widgetType: ExecutiveWidgetType;
    title: string;
    sortOrder: number;
    columnSpan: number;
    isVisible: boolean;
  }>,
): WidgetConfig[] {
  return widgets.map((w) => ({
    widgetType: w.widgetType,
    title: w.title,
    sortOrder: w.sortOrder,
    columnSpan: w.columnSpan,
    isVisible: w.isVisible,
  }));
}

export async function ensureExecutiveDashboard(profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  let dashboard = await prisma.executiveDashboard.findFirst({
    where: { ...whereProfileOwned(pid), isDefault: true },
    include: { widgets: { orderBy: { sortOrder: "asc" } } },
  });

  if (!dashboard) {
    dashboard = await prisma.executiveDashboard.create({
      data: {
        profileId: pid,
        name: "Executive Command Center",
        isDefault: true,
        widgets: {
          create: DEFAULT_WIDGETS.map((w) => ({
            widgetType: w.widgetType,
            title: w.title,
            sortOrder: w.sortOrder,
            columnSpan: w.columnSpan,
            isVisible: w.isVisible,
          })),
        },
      },
      include: { widgets: { orderBy: { sortOrder: "asc" } } },
    });
  } else if (dashboard.widgets.length === 0) {
    await prisma.executiveWidget.createMany({
      data: DEFAULT_WIDGETS.map((w) => ({
        dashboardId: dashboard!.id,
        widgetType: w.widgetType,
        title: w.title,
        sortOrder: w.sortOrder,
        columnSpan: w.columnSpan,
        isVisible: w.isVisible,
      })),
    });
    dashboard = await prisma.executiveDashboard.findUniqueOrThrow({
      where: { id: dashboard.id },
      include: { widgets: { orderBy: { sortOrder: "asc" } } },
    });
  }

  return dashboard;
}

export async function getWidgetLayout(profileId?: string | null): Promise<WidgetConfig[]> {
  const dashboard = await ensureExecutiveDashboard(profileId);
  return mergeWidgetLayout(widgetConfigFromDb(dashboard.widgets));
}

export async function saveWidgetLayout(
  widgets: WidgetConfig[],
  profileId?: string | null,
): Promise<WidgetConfig[]> {
  const dashboard = await ensureExecutiveDashboard(profileId);

  for (const w of widgets) {
    const existing = await prisma.executiveWidget.findFirst({
      where: { dashboardId: dashboard.id, widgetType: w.widgetType },
    });
    if (existing) {
      await prisma.executiveWidget.update({
        where: { id: existing.id },
        data: {
          title: w.title,
          sortOrder: w.sortOrder,
          columnSpan: w.columnSpan,
          isVisible: w.isVisible,
        },
      });
    } else {
      await prisma.executiveWidget.create({
        data: {
          dashboardId: dashboard.id,
          widgetType: w.widgetType,
          title: w.title,
          sortOrder: w.sortOrder,
          columnSpan: w.columnSpan,
          isVisible: w.isVisible,
        },
      });
    }
  }

  const layout = await prisma.dashboardLayout.findFirst({
    where: { profileId: dashboard.profileId },
  });
  if (layout) {
    await prisma.dashboardLayout.update({
      where: { id: layout.id },
      data: { layout: JSON.stringify(widgets) },
    });
  } else {
    await prisma.dashboardLayout.create({
      data: {
        profileId: dashboard.profileId,
        layout: JSON.stringify(widgets),
      },
    });
  }

  return widgets;
}

export async function computePriorityScores(limit = 50): Promise<PriorityResult[]> {
  const userId = await resolveUserId();
  const profile = await getActiveProfileForMatching(userId);
  const linkedOppIds = new Set(
    (
      await prisma.projectOpportunity.findMany({
        where: { project: { userId } },
        select: { opportunityId: true },
      })
    ).map((l) => l.opportunityId),
  );

  const outcomes = await prisma.opportunityOutcome.groupBy({
    by: ["outcome"],
    where: { opportunity: { userId } },
    _count: true,
  });
  const won = outcomes.find((o) => o.outcome === "APPROVED")?._count ?? 0;
  const total = outcomes.reduce((s, o) => s + o._count, 0);
  const historicalSuccess = total > 0 ? Math.round((won / total) * 100) : 50;

  const opportunities = await prisma.opportunity.findMany({
    where: { userId },
    include: { score: true, savedLoot: true, source: true },
    take: limit * 2,
    orderBy: { updatedAt: "desc" },
  });

  const results: PriorityResult[] = [];
  for (const opp of opportunities) {
    const match = profile
      ? calculateProfileMatch(profile, opportunityToMatchingInput(opp))
      : undefined;
    const result = computePriorityScore({
      opportunityId: opp.id,
      lootScore: opp.score?.totalScore ?? 50,
      deadlineDays: daysUntil(opp.deadline),
      estimatedValue: opp.estimatedValue,
      profileFit: match?.matchScore ?? 50,
      projectRelevance: linkedOppIds.has(opp.id) ? 85 : 20,
      historicalSuccess,
      confidence: opp.source?.trustLevel === "VERIFIED" ? 90 : 70,
      estimatedEffortHours: estimateTimeMinutes(opp.effortLevel) / 60,
    });

    await prisma.priorityScore.create({
      data: {
        opportunityId: opp.id,
        totalScore: result.totalScore,
        factors: JSON.stringify(result.factors),
        explanation: result.summary,
      },
    });
    results.push(result);
  }

  return rankByPriority(results).slice(0, limit);
}

export async function buildDailyBriefing(profileId?: string | null): Promise<DailyBrief> {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    newOpps,
    expiringOpps,
    activeApps,
    priceAlerts,
    fundingProjects,
    milestones,
    docAlerts,
    automationEvents,
    priorities,
  ] = await Promise.all([
    prisma.opportunity.findMany({
      where: { userId, createdAt: { gte: todayStart } },
      take: 10,
      orderBy: { estimatedValue: "desc" },
    }),
    prisma.opportunity.findMany({
      where: { userId, deadline: { gte: new Date(), lte: weekEnd } },
      take: 10,
      orderBy: { deadline: "asc" },
    }),
    prisma.savedLoot.findMany({
      where: { userId, status: { in: ["APPLYING", "WAITING", "RESEARCHING"] } },
      include: { opportunity: true },
      take: 10,
    }),
    prisma.priceAlert.findMany({
      where: { profileId: pid, isRead: false },
      include: { listing: true },
      take: 5,
    }),
    prisma.project.findMany({
      where: whereProfileOwned(pid),
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.projectMilestone.findMany({
      where: {
        targetDate: { gte: todayStart, lte: weekEnd },
        project: whereProfileOwned(pid),
      },
      include: { project: true },
      take: 5,
    }),
    prisma.vaultDocument.findMany({
      where: {
        expirationDate: { gte: new Date(), lte: weekEnd },
        ...whereProfileOwned(pid),
      },
      take: 5,
    }),
    prisma.automationEvent.findMany({
      where: { createdAt: { gte: todayStart }, blocked: true, opportunity: { userId } },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
    computePriorityScores(5),
  ]);

  const toBriefItem = (
    type: string,
    title: string,
    reason: string,
    priority: ExecutiveNotificationPriority,
    extra?: Partial<BriefItem>,
  ): BriefItem => ({ type, title, reason, priority, ...extra });

  const brief = generateDailyBrief({
    newOpportunities: newOpps.map((o) =>
      toBriefItem(
        "new_opportunity",
        o.title,
        `Discovered today — est. $${o.estimatedValue.toLocaleString()}`,
        "MEDIUM",
        { estimatedValue: o.estimatedValue, href: `/opportunities/${o.id}` },
      ),
    ),
    deadlineChanges: expiringOpps.map((o) =>
      toBriefItem(
        "deadline",
        o.title,
        `Deadline ${o.deadline?.toLocaleDateString() ?? "soon"}`,
        daysUntil(o.deadline)! <= 3 ? "CRITICAL" : "HIGH",
        { href: `/opportunities/${o.id}` },
      ),
    ),
    applicationsNeedingAttention: activeApps.map((a) =>
      toBriefItem(
        "application",
        a.opportunity.title,
        `Status: ${a.status} — may need follow-up`,
        a.status === "WAITING" ? "HIGH" : "MEDIUM",
        { href: `/opportunities/${a.opportunityId}` },
      ),
    ),
    priceDrops: priceAlerts.map((a) =>
      toBriefItem(
        "price_drop",
        a.listing?.title ?? a.title,
        a.message || "Price alert triggered",
        "MEDIUM",
        { href: a.listingId ? `/marketplace/${a.listingId}` : "/marketplace" },
      ),
    ),
    fundingUpdates: fundingProjects.map((p) =>
      toBriefItem("funding", p.name, "Project funding updated", "INFORMATIONAL", {
        href: `/projects/${p.id}`,
      }),
    ),
    projectMilestones: milestones.map((m) =>
      toBriefItem(
        "milestone",
        `${m.project.name}: ${m.title}`,
        `Due ${m.targetDate?.toLocaleDateString() ?? "soon"}`,
        "MEDIUM",
        { href: `/projects/${m.projectId}` },
      ),
    ),
    documentExpirations: docAlerts.map((d) =>
      toBriefItem(
        "document",
        d.title,
        `Expires ${d.expirationDate?.toLocaleDateString() ?? "soon"}`,
        "HIGH",
        { href: "/vault" },
      ),
    ),
    automationAlerts: automationEvents.map((e) =>
      toBriefItem(
        "automation",
        e.automationName,
        e.explanation || "Automation blocked — review required",
        "HIGH",
        { href: "/automations" },
      ),
    ),
    suggestedPriorities: priorities.map((p) =>
      toBriefItem(
        "priority",
        `Opportunity ${p.opportunityId.slice(0, 8)}`,
        p.summary,
        p.totalScore >= 80 ? "CRITICAL" : "HIGH",
        { href: `/opportunities/${p.opportunityId}` },
      ),
    ),
    estimatedPotentialValue: newOpps.reduce((s, o) => s + o.estimatedValue, 0),
    estimatedTimeRequired: activeApps.reduce(
      (s, a) => s + estimateTimeMinutes(a.opportunity.effortLevel),
      0,
    ),
  });

  await prisma.executiveBrief.create({
    data: {
      profileId: pid,
      briefType: "DAILY",
      title: brief.title,
      content: JSON.stringify(brief),
      summary: summarizeBrief(brief),
      estimatedValue: brief.estimatedPotentialValue,
      estimatedMinutes: brief.estimatedTimeRequired,
    },
  });

  return brief;
}

export async function buildWeeklyReport(profileId?: string | null): Promise<WeeklyReport> {
  const { profileId: pid } = await requireProfileScope(profileId);
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const [
    newOpps,
    submitted,
    approved,
    denied,
    savings,
    income,
    projects,
    automationCount,
    sourceGroups,
    categoryGroups,
    goals,
    topPriorities,
  ] = await Promise.all([
    prisma.opportunity.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.savedLoot.count({
      where: { status: "APPLYING", updatedAt: { gte: weekAgo } },
    }),
    prisma.savedLoot.count({
      where: { status: "WON", updatedAt: { gte: weekAgo } },
    }),
    prisma.savedLoot.count({
      where: { status: "LOST", updatedAt: { gte: weekAgo } },
    }),
    prisma.savingsRecord.aggregate({
      where: { createdAt: { gte: weekAgo }, ...whereProfileOwned(pid) },
      _sum: { amount: true },
    }),
    prisma.incomeRecord.aggregate({
      where: { createdAt: { gte: weekAgo }, ...whereProfileOwned(pid) },
      _sum: { amount: true },
    }),
    prisma.projectActivity.count({
      where: {
        createdAt: { gte: weekAgo },
        activityType: "MILESTONE_REACHED",
        project: whereProfileOwned(pid),
      },
    }),
    prisma.automationEvent.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.opportunity.groupBy({
      by: ["sourceId"],
      where: { createdAt: { gte: weekAgo } },
      _count: true,
      orderBy: { _count: { sourceId: "desc" } },
      take: 5,
    }),
    prisma.opportunity.groupBy({
      by: ["category"],
      where: { createdAt: { gte: weekAgo } },
      _count: true,
      orderBy: { _count: { category: "desc" } },
      take: 5,
    }),
    getGoals(),
    computePriorityScores(3),
  ]);

  const sources = await prisma.source.findMany({
    where: { id: { in: sourceGroups.map((s) => s.sourceId).filter(Boolean) as string[] } },
  });
  const sourceMap = new Map(sources.map((s) => [s.id, s.name]));

  const report = generateWeeklyReport({
    newOpportunitiesDiscovered: newOpps,
    applicationsSubmitted: submitted,
    applicationsApproved: approved,
    applicationsDenied: denied,
    moneySaved: savings._sum.amount ?? 0,
    moneyEarned: income._sum.amount ?? 0,
    projectsAdvanced: projects,
    topSources: sourceGroups.map((s) => ({
      name: sourceMap.get(s.sourceId ?? "") ?? "Unknown",
      count: s._count,
    })),
    topCategories: categoryGroups.map((c) => ({
      name: c.category,
      count: c._count,
    })),
    automationActivity: automationCount,
    goalsAchieved: goals.filter((g) => g.percent >= 100).length,
    upcomingPriorities: topPriorities.map((p) => p.summary),
  });

  await prisma.executiveReport.create({
    data: {
      profileId: pid,
      reportType: "WEEKLY_BRIEF",
      title: report.title,
      content: JSON.stringify(report),
      format: "JSON",
    },
  });

  return report;
}

export async function getExecutiveTimeline(limit = 100): Promise<TimelineEvent[]> {
  const events: TimelineEvent[] = [];
  const [
    applications,
    projects,
    purchases,
    funding,
    documents,
    reminders,
    automationEvents,
    financial,
  ] = await Promise.all([
    prisma.savedLoot.findMany({
      include: { opportunity: true },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
    prisma.projectActivity.findMany({
      include: { project: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.projectPurchase.findMany({
      include: { listing: true },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.fundingRoadmap.findMany({
      include: { project: true },
      orderBy: { updatedAt: "desc" },
      take: 15,
    }),
    prisma.vaultDocument.findMany({
      where: { expirationDate: { not: null } },
      orderBy: { expirationDate: "asc" },
      take: 15,
    }),
    prisma.reminder.findMany({
      include: { opportunity: true },
      orderBy: { dueAt: "desc" },
      take: 15,
    }),
    prisma.automationEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.financialEvent.findMany({
      orderBy: { eventDate: "desc" },
      take: 20,
    }),
  ]);

  for (const a of applications) {
    events.push({
      id: `app-${a.id}`,
      title: `${a.opportunity.title} — ${a.status}`,
      date: a.updatedAt,
      category: "application",
      description: `Application status: ${a.status}`,
      href: `/opportunities/${a.opportunityId}`,
    });
  }
  for (const p of projects) {
    events.push({
      id: `proj-${p.id}`,
      title: p.title,
      date: p.createdAt,
      category: "project",
      description: p.project.name,
      href: `/projects/${p.projectId}`,
    });
  }
  for (const p of purchases) {
    events.push({
      id: `purchase-${p.id}`,
      title: p.listing?.title ?? p.item,
      date: p.createdAt,
      category: "marketplace",
      description: `Estimated cost $${p.estimatedCost.toLocaleString()}`,
      href: p.listingId ? `/marketplace/${p.listingId}` : undefined,
    });
  }
  for (const f of funding) {
    events.push({
      id: `fund-${f.id}`,
      title: f.title,
      date: f.updatedAt,
      category: "funding",
      description: f.project.name,
      href: `/funding/${f.projectId}`,
    });
  }
  for (const d of documents) {
    if (d.expirationDate) {
      events.push({
        id: `doc-${d.id}`,
        title: d.title,
        date: d.expirationDate,
        category: "document",
        description: "Document expiration",
        href: "/vault",
      });
    }
  }
  for (const r of reminders) {
    events.push({
      id: `rem-${r.id}`,
      title: r.title,
      date: r.dueAt,
      category: "reminder",
      description: r.opportunity?.title,
      href: r.opportunityId ? `/opportunities/${r.opportunityId}` : undefined,
    });
  }
  for (const e of automationEvents) {
    events.push({
      id: `auto-${e.id}`,
      title: e.automationName,
      date: e.createdAt,
      category: "automation",
      description: e.explanation,
      href: "/automations",
    });
  }
  for (const f of financial) {
    events.push({
      id: `fin-${f.id}`,
      title: f.description || f.eventType,
      date: f.eventDate,
      category: "financial",
      description: `$${f.amount.toLocaleString()} — ${f.status}`,
      href: "/wealth",
    });
  }

  return aggregateTimeline(events).slice(0, limit);
}

export async function getFinancialSnapshot(profileId?: string | null): Promise<FinancialSnapshot> {
  const { profileId: pid } = await requireProfileScope(profileId);
  const [wealth, fundingCount, assetCount, grantTotal] = await Promise.all([
    getWealthDashboard(pid),
    prisma.vaultApplication.count({
      where: {
        status: { in: ["DRAFT", "NEEDS_DOCUMENTS", "NEEDS_REVIEW", "READY_TO_SUBMIT", "SUBMITTED", "WAITING"] },
        ...whereProfileOwned(pid),
      },
    }),
    prisma.assetRecord.count({ where: whereProfileOwned(pid) }),
    prisma.incomeRecord.aggregate({
      where: {
        category: "GRANT",
        status: "CONFIRMED",
        ...whereProfileOwned(pid),
      },
      _sum: { amount: true },
    }),
  ]);

  const confirmedValue =
    wealth.metrics.moneyEarnedConfirmed + wealth.metrics.moneySavedConfirmed;
  const estimatedPipeline = wealth.metrics.lifetimeValue;

  return buildFinancialSnapshot({
    confirmedValue,
    estimatedPipelineValue: estimatedPipeline,
    moneySaved: wealth.metrics.moneySaved,
    moneyEarned: wealth.metrics.moneyEarned,
    assetsAcquired: assetCount,
    fundingSecured: grantTotal._sum.amount ?? 0,
    totalHoursInvested: wealth.metrics.hoursInvested,
    activeFundingRequests: fundingCount,
    estimatedOutstandingValue: Math.max(0, estimatedPipeline - confirmedValue),
  });
}

export async function getRiskCenter(profileId?: string | null): Promise<RiskItem[]> {
  const { profileId: pid } = await requireProfileScope(profileId);
  const weekAgo = new Date();
  const risks: RiskItem[] = [];

  const [missedDeadlines, expiredDocs, missingDocs, inactiveAutomations, lowConfidence] =
    await Promise.all([
      prisma.opportunity.findMany({
        where: { deadline: { lt: new Date() }, savedLoot: { status: { notIn: ["WON", "LOST", "ARCHIVED"] } } },
        take: 10,
      }),
      prisma.vaultDocument.findMany({
        where: { expirationDate: { lt: new Date() }, ...whereProfileOwned(pid) },
        take: 10,
      }),
      prisma.vaultApplication.findMany({
        where: {
          status: { in: ["DRAFT", "NEEDS_DOCUMENTS", "NEEDS_REVIEW"] },
          ...whereProfileOwned(pid),
        },
        include: { opportunity: true },
        take: 10,
      }),
      prisma.automationRule.findMany({ where: { isActive: false }, take: 5 }),
      prisma.opportunity.findMany({
        where: { score: { totalScore: { lt: 40 } }, savedLoot: { isNot: null } },
        include: { score: true },
        take: 5,
      }),
    ]);

  for (const o of missedDeadlines) {
    risks.push({
      id: `missed-${o.id}`,
      title: o.title,
      severity: "CRITICAL",
      category: "missed_deadline",
      suggestedAction: "Review deadline and update status or archive",
      href: `/opportunities/${o.id}`,
    });
  }
  for (const d of expiredDocs) {
    risks.push({
      id: `expired-${d.id}`,
      title: d.title,
      severity: "HIGH",
      category: "expired_document",
      suggestedAction: "Renew or replace expired document",
      href: "/vault",
    });
  }
  for (const a of missingDocs) {
    risks.push({
      id: `app-${a.id}`,
      title: a.opportunity?.title ?? a.title,
      severity: "MEDIUM",
      category: "incomplete_application",
      suggestedAction: "Complete required documents and submit",
      href: `/applications/${a.id}`,
    });
  }
  for (const r of inactiveAutomations) {
    risks.push({
      id: `auto-${r.id}`,
      title: r.name,
      severity: "LOW",
      category: "inactive_automation",
      suggestedAction: "Re-enable automation rule or remove if obsolete",
      href: "/automations",
    });
  }
  for (const o of lowConfidence) {
    risks.push({
      id: `lowconf-${o.id}`,
      title: o.title,
      severity: "MEDIUM",
      category: "low_confidence",
      suggestedAction: "Verify source and reassess before investing time",
      href: `/opportunities/${o.id}`,
    });
  }

  const projectDelays = await prisma.project.findMany({
    where: {
      targetCompletionDate: { lt: new Date() },
      status: { in: ["PLANNING", "ACTIVE"] },
      ...whereProfileOwned(pid),
    },
    take: 5,
  });
  for (const p of projectDelays) {
    risks.push({
      id: `delay-${p.id}`,
      title: p.name,
      severity: "HIGH",
      category: "project_delay",
      suggestedAction: "Review timeline and adjust milestones",
      href: `/projects/${p.id}`,
    });
  }

  return rankRisks(risks);
}

export async function getDecisionQueue(profileId?: string | null): Promise<DecisionItem[]> {
  const { userId, profileId: pid } = await requireProfileScope(profileId);
  const [queue, approvals] = await Promise.all([
    prisma.decisionQueue.findMany({
      where: { ...whereProfileOwned(pid), status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    getPendingApprovals(userId),
  ]);

  const items: DecisionItem[] = queue.map((q) => ({
    id: q.id,
    title: q.title,
    description: q.description,
    actionType: q.actionType,
    priority: q.priority,
    relatedType: q.relatedType,
    relatedId: q.relatedId,
  }));

  for (const a of approvals) {
    items.push({
      id: a.id,
      title: a.title,
      description: a.description ?? "",
      actionType: a.type,
      priority: "HIGH",
      relatedType: "opportunity",
      relatedId: a.opportunityId ?? "",
    });
  }

  return items;
}

export async function getIntelligenceFeed(limit = 20): Promise<FeedItem[]> {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const feed: FeedItem[] = [];

  const [trending, updated, newSources, savedChanges, marketplace] = await Promise.all([
    prisma.opportunity.findMany({
      include: { score: true, source: true },
      orderBy: { score: { totalScore: "desc" } },
      take: 5,
    }),
    prisma.opportunity.findMany({
      where: { updatedAt: { gte: weekAgo } },
      include: { source: true },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.source.findMany({
      where: { createdAt: { gte: weekAgo }, trustLevel: { in: ["VERIFIED", "HIGH"] } },
      take: 3,
    }),
    prisma.savedLoot.findMany({
      where: { updatedAt: { gte: weekAgo } },
      include: { opportunity: { include: { source: true } } },
      take: 5,
    }),
    prisma.listing.findMany({
      where: { createdAt: { gte: weekAgo } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  for (const o of trending) {
    feed.push({
      id: `trend-${o.id}`,
      title: o.title,
      reason: `High loot score (${o.score?.totalScore ?? 0})`,
      source: o.source?.name ?? "LootFinder",
      confidence: o.source?.trustLevel ?? "MEDIUM",
      href: `/opportunities/${o.id}`,
    });
  }
  for (const o of updated) {
    feed.push({
      id: `upd-${o.id}`,
      title: o.title,
      reason: "Recently updated program details",
      source: o.source?.name ?? "LootFinder",
      confidence: o.source?.trustLevel ?? "MEDIUM",
      href: `/opportunities/${o.id}`,
    });
  }
  for (const s of newSources) {
    feed.push({
      id: `src-${s.id}`,
      title: s.name,
      reason: "New high-confidence source added",
      source: "Source Intelligence",
      confidence: s.trustLevel,
      href: `/sources/${s.id}`,
    });
  }
  for (const s of savedChanges) {
    feed.push({
      id: `saved-${s.id}`,
      title: s.opportunity.title,
      reason: `Saved opportunity status: ${s.status}`,
      source: s.opportunity.source?.name ?? "LootFinder",
      confidence: "HIGH",
      href: `/opportunities/${s.opportunityId}`,
    });
  }
  for (const l of marketplace) {
    feed.push({
      id: `mkt-${l.id}`,
      title: l.title,
      reason: "New marketplace listing",
      source: "Marketplace",
      confidence: "MEDIUM",
      href: `/marketplace/${l.id}`,
    });
  }

  return feed.slice(0, limit);
}

async function buildSearchCorpus(): Promise<SearchResult[]> {
  const [opps, projects, docs, apps, listings, sources, goals] = await Promise.all([
    prisma.opportunity.findMany({ select: { id: true, title: true, category: true }, take: 200 }),
    prisma.project.findMany({ select: { id: true, name: true, projectType: true }, take: 50 }),
    prisma.vaultDocument.findMany({ select: { id: true, title: true, docType: true }, take: 100 }),
    prisma.vaultApplication.findMany({
      select: { id: true, title: true, status: true },
      take: 50,
    }),
    prisma.listing.findMany({ select: { id: true, title: true, category: true }, take: 50 }),
    prisma.source.findMany({ select: { id: true, name: true, category: true }, take: 30 }),
    prisma.wealthGoal.findMany({ select: { id: true, title: true, goalType: true }, take: 20 }),
  ]);

  const results: SearchResult[] = [];
  for (const o of opps) {
    results.push({
      type: "opportunity",
      id: o.id,
      title: o.title,
      subtitle: o.category,
      href: `/opportunities/${o.id}`,
    });
  }
  for (const p of projects) {
    results.push({
      type: "project",
      id: p.id,
      title: p.name,
      subtitle: p.projectType,
      href: `/projects/${p.id}`,
    });
  }
  for (const d of docs) {
    results.push({
      type: "document",
      id: d.id,
      title: d.title,
      subtitle: d.docType,
      href: "/vault",
    });
  }
  for (const a of apps) {
    results.push({
      type: "application",
      id: a.id,
      title: a.title,
      subtitle: a.status,
      href: `/applications/${a.id}`,
    });
  }
  for (const l of listings) {
    results.push({
      type: "marketplace",
      id: l.id,
      title: l.title,
      subtitle: l.category,
      href: `/marketplace/${l.id}`,
    });
  }
  for (const s of sources) {
    results.push({
      type: "source",
      id: s.id,
      title: s.name,
      subtitle: s.category ?? "",
      href: `/sources/${s.id}`,
    });
  }
  for (const g of goals) {
    results.push({
      type: "goal",
      id: g.id,
      title: g.title,
      subtitle: g.goalType,
      href: "/wealth",
    });
  }
  return results;
}

export async function executiveSearch(query: string, limit = 20): Promise<SearchResult[]> {
  const corpus = await buildSearchCorpus();
  return searchExecutive(query, corpus, limit);
}

export async function getExecutiveNotifications(profileId?: string | null) {
  const { userId } = await requireProfileScope(profileId);
  const notifications = await listActiveNotifications(userId, false, 50);
  return { notifications };
}

export async function refreshSystemHealth() {
  const [oppCount, projectCount, automationCount, sources] = await Promise.all([
    prisma.opportunity.count(),
    prisma.project.count(),
    prisma.automationRule.count({ where: { isActive: true } }),
    prisma.source.findMany({
      where: { connectorId: { not: null } },
      select: { connectorId: true, name: true, isVerified: true },
    }),
  ]);

  const connectorStatus = Object.fromEntries(
    sources.map((c) => [c.connectorId ?? c.name, c.isVerified ? "healthy" : "unverified"]),
  );

  return prisma.systemHealth.upsert({
    where: { id: "global" },
    create: {
      id: "global",
      status: "healthy",
      opportunityCount: oppCount,
      projectCount,
      automationCount,
      connectorStatus: JSON.stringify(connectorStatus),
      lastIndexedAt: new Date(),
    },
    update: {
      opportunityCount: oppCount,
      projectCount,
      automationCount,
      connectorStatus: JSON.stringify(connectorStatus),
      lastIndexedAt: new Date(),
    },
  });
}

export async function generateExecutiveReport(
  reportType: ExecutiveReportType,
  profileId?: string | null,
) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const title = REPORT_LABELS[reportType];
  let content: Record<string, unknown> = {};

  switch (reportType) {
    case "DAILY_BRIEF":
      content = { brief: await buildDailyBriefing(pid) };
      break;
    case "WEEKLY_BRIEF":
      content = { report: await buildWeeklyReport(pid) };
      break;
    case "RISK_SUMMARY":
      content = { risks: await getRiskCenter(pid) };
      break;
    case "PORTFOLIO_SUMMARY": {
      const [financial, goals] = await Promise.all([
        getFinancialSnapshot(pid),
        getWealthGoals(pid),
      ]);
      content = { financial, goals };
      break;
    }
    default:
      content = { stats: await getCommandCenterStats(await resolveUserId()) };
  }

  const record = await prisma.executiveReport.create({
    data: {
      profileId: pid,
      reportType,
      title,
      content: JSON.stringify(content),
      format: "JSON",
    },
  });

  return { record, content };
}

const REPORT_LABELS: Record<ExecutiveReportType, string> = {
  DAILY_BRIEF: "Daily Brief",
  WEEKLY_BRIEF: "Weekly Brief",
  MONTHLY_SUMMARY: "Monthly Executive Summary",
  PROJECT_SUMMARY: "Project Summary",
  FUNDING_SUMMARY: "Funding Summary",
  OPPORTUNITY_SUMMARY: "Opportunity Summary",
  MARKETPLACE_SUMMARY: "Marketplace Summary",
  RISK_SUMMARY: "Risk Summary",
  AUTOMATION_SUMMARY: "Automation Summary",
  PORTFOLIO_SUMMARY: "Portfolio Summary",
};

export async function exportReport(
  reportType: ExecutiveReportType,
  format: "markdown" | "csv",
  profileId?: string | null,
) {
  const { content } = await generateExecutiveReport(reportType, profileId);

  if (format === "markdown") {
    const sections = Object.entries(content).map(([heading, body]) => ({
      heading,
      body: typeof body === "string" ? body : JSON.stringify(body, null, 2),
    }));
    return formatReportAsMarkdown(REPORT_LABELS[reportType], sections);
  }

  const rows: Array<Record<string, string | number>> = [];
  if (reportType === "RISK_SUMMARY" && Array.isArray(content.risks)) {
    for (const r of content.risks as RiskItem[]) {
      rows.push({ title: r.title, severity: r.severity, category: r.category, action: r.suggestedAction });
    }
  }
  return formatReportAsCsv(rows);
}

export interface ExecutiveDashboardData {
  stats: Awaited<ReturnType<typeof getCommandCenterStats>>;
  widgets: WidgetConfig[];
  dailyBrief: DailyBrief;
  financial: FinancialSnapshot;
  risks: RiskItem[];
  decisions: DecisionItem[];
  feed: FeedItem[];
  timeline: TimelineEvent[];
  priorities: PriorityResult[];
  goals: Awaited<ReturnType<typeof getGoals>>;
  wealthGoals: Awaited<ReturnType<typeof getWealthGoals>>;
  planner: Awaited<ReturnType<typeof getPlannerDashboard>>;
  marketplace: Awaited<ReturnType<typeof getMarketplaceDashboard>>;
  vault: Awaited<ReturnType<typeof getVaultDashboard>>;
  automation: Awaited<ReturnType<typeof getAutomationDashboard>>;
  systemHealth: Awaited<ReturnType<typeof refreshSystemHealth>>;
  reminders: Awaited<ReturnType<typeof getDueDashboardReminders>>;
  notifications: Awaited<ReturnType<typeof getExecutiveNotifications>>;
  legendaryOpps: Array<{ id: string; title: string; value: number; score: number }>;
  actionOpps: Array<{ id: string; title: string; status: string; deadline: Date | null }>;
  expiringOpps: Array<{ id: string; title: string; deadline: Date }>;
}

export async function getExecutiveDashboard(
  profileId?: string | null,
): Promise<ExecutiveDashboardData> {
  const userId = await resolveUserId();
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);

  const [
    stats,
    widgets,
    dailyBrief,
    financial,
    risks,
    decisions,
    feed,
    timeline,
    priorities,
    goals,
    wealthGoals,
    planner,
    marketplace,
    vault,
    automation,
    systemHealth,
    reminders,
    notifications,
    legendaryOpps,
    actionOpps,
    expiringOpps,
  ] = await Promise.all([
    getCommandCenterStats(userId),
    getWidgetLayout(profileId),
    buildDailyBriefing(profileId),
    getFinancialSnapshot(profileId),
    getRiskCenter(profileId),
    getDecisionQueue(profileId),
    getIntelligenceFeed(),
    getExecutiveTimeline(30),
    computePriorityScores(10),
    getGoals(),
    getWealthGoals(profileId ?? undefined),
    getPlannerDashboard(profileId),
    getMarketplaceDashboard(),
    getVaultDashboard(profileId ?? undefined),
    getAutomationDashboard(userId),
    refreshSystemHealth(),
    getDueDashboardReminders(),
    getExecutiveNotifications(profileId),
    prisma.opportunity.findMany({
      where: { userId, score: { totalScore: { gte: 90 } } },
      include: { score: true },
      take: 5,
      orderBy: { estimatedValue: "desc" },
    }),
    prisma.savedLoot.findMany({
      where: { userId, status: { in: ["APPLYING", "RESEARCHING", "INTERESTED"] } },
      include: { opportunity: true },
      take: 8,
      orderBy: { updatedAt: "desc" },
    }),
    prisma.opportunity.findMany({
      where: { userId, deadline: { gte: new Date(), lte: weekEnd } },
      take: 8,
      orderBy: { deadline: "asc" },
    }),
  ]);

  return {
    stats,
    widgets,
    dailyBrief,
    financial,
    risks,
    decisions,
    feed,
    timeline,
    priorities,
    goals,
    wealthGoals,
    planner,
    marketplace,
    vault,
    automation,
    systemHealth,
    reminders,
    notifications,
    legendaryOpps: legendaryOpps.map((o) => ({
      id: o.id,
      title: o.title,
      value: o.estimatedValue,
      score: o.score?.totalScore ?? 0,
    })),
    actionOpps: actionOpps.map((a) => ({
      id: a.opportunityId,
      title: a.opportunity.title,
      status: a.status,
      deadline: a.opportunity.deadline,
    })),
    expiringOpps: expiringOpps
      .filter((o) => o.deadline)
      .map((o) => ({ id: o.id, title: o.title, deadline: o.deadline! })),
  };
}

export async function seedEccData() {
  const userId = await resolveUserId();
  await ensureExecutiveDashboard();

  const health = await prisma.systemHealth.findUnique({ where: { id: "global" } });
  if (!health) await refreshSystemHealth();

  const decisionCount = await prisma.decisionQueue.count();
  if (decisionCount === 0) {
    const pending = await getPendingApprovals(userId);
    if (pending.length === 0) {
      await prisma.decisionQueue.createMany({
        data: [
          {
            title: "Review SBA Microloan application",
            description: "Application draft ready — review documents before submission",
            actionType: "review_application",
            relatedType: "opportunity",
            relatedId: "",
            priority: "HIGH",
          },
          {
            title: "Approve document export bundle",
            description: "Export bundle includes sensitive tax documents",
            actionType: "approve_export",
            relatedType: "vault",
            relatedId: "",
            priority: "MEDIUM",
          },
        ],
      });
    }
  }

  const notifCount = await prisma.notification.count({
    where: { migratedFrom: "ExecutiveNotification" },
  });
  if (notifCount === 0) {
    const { profileId: pid } = await requireProfileScope(null);
    const { publishNotification } = await import("@/lib/notifications");
    await publishNotification({
      userId,
      profileId: pid,
      type: "SYSTEM_NOTICE",
      category: "DEADLINE",
      priority: "CRITICAL",
      title: "Deadline approaching",
      message: "3 opportunities expire this week",
      dedupe: { key: "ecc-seed:deadline" },
      migratedFrom: "ExecutiveNotification",
    });
    await publishNotification({
      userId,
      profileId: pid,
      type: "APPLICATION_ACTION_REQUIRED",
      category: "APPLICATION",
      priority: "HIGH",
      title: "Application needs review",
      message: "SBA Microloan application is ready for final review",
      dedupe: { key: "ecc-seed:application" },
      migratedFrom: "ExecutiveNotification",
    });
    await publishNotification({
      userId,
      profileId: pid,
      type: "SYSTEM_NOTICE",
      category: "SYSTEM",
      priority: "INFORMATIONAL",
      title: "Weekly report available",
      message: "Your weekly executive report has been generated",
      dedupe: { key: "ecc-seed:report" },
      migratedFrom: "ExecutiveNotification",
    });
  }
}

export async function snoozeNotification(userId: string, id: string, until: Date) {
  return snoozeCanonicalNotification(userId, id, until);
}

export async function dismissNotification(userId: string, id: string) {
  return dismissCanonicalNotification(userId, id);
}

export async function resolveDecision(
  id: string,
  status: "APPROVED" | "REJECTED" | "DEFERRED",
) {
  return prisma.decisionQueue.update({
    where: { id },
    data: { status },
  });
}
