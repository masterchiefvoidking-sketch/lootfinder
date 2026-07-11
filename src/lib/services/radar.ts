import { prisma } from "@/lib/prisma";
import type {
  RadarChangeType,
  ChangeSeverity,
  DigestMode,
  QuietHoursMode,
} from "@/generated/prisma/client";
import { getActiveProfileForMatching } from "./profile";
import { requireProfileScope, whereProfileOwned } from "@/lib/auth/profile-scope";
import { assertWatchlistOwned } from "@/lib/auth/ownership";
import { createSavedSearch, getSavedSearch } from "@/lib/search";
import { buildOpportunityWhere } from "@/lib/search/filters/opportunity";
import { publishNotification } from "@/lib/notifications";
import { calculateProfileMatch, opportunityToMatchingInput } from "@/lib/matching";
import { estimateTimeMinutes } from "./command-center";
import {
  detectChanges,
  snapshotFromOpportunity,
  generateDiffs,
  diffTypeForField,
  prioritizeAlert,
  rankAlerts,
  shouldSuppressDuplicate,
  generateDigest,
  shouldDeliverDigest,
  evaluateAllRules,
  isQuietHours,
  shouldDeliverAlert,
  calculateTrend,
  detectSeasonalPattern,
  DEFAULT_WATCHLISTS,
  DEFAULT_RADAR_RULES,
  type OpportunitySnapshot,
  type MissedOpportunity,
  type RadarRuleDef,
} from "@/lib/radar";

export async function ensureRadarSettings(profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const existing = await prisma.radarSettings.findFirst({
    where: { profileId: pid },
  });
  if (existing) return existing;
  return prisma.radarSettings.create({
    data: { profileId: pid, digestMode: "DAILY_SUMMARY" },
  });
}

export async function getWatchlists(profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.radarWatchlist.findMany({
    where: whereProfileOwned(pid),
    include: { _count: { select: { items: true, events: true } } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createWatchlist(data: {
  name: string;
  description?: string;
  category?: string;
  filters?: Record<string, unknown>;
  savedSearchId?: string;
  profileId?: string | null;
}) {
  const { userId, profileId: pid } = await requireProfileScope(data.profileId);

  let savedSearchId = data.savedSearchId ?? null;
  if (!savedSearchId && data.filters && Object.keys(data.filters).length > 0) {
    const created = await createSavedSearch(userId, {
      profileId: pid,
      name: data.name,
      description: data.description,
      context: "RADAR",
      filters: {
        version: "search-filters-v1",
        ...(data.category ? { categories: [data.category] } : {}),
      },
    });
    savedSearchId = created.id;
  }

  return prisma.radarWatchlist.create({
    data: {
      profileId: pid,
      savedSearchId,
      name: data.name,
      description: data.description ?? "",
      category: data.category ?? "",
      filters: JSON.stringify(data.filters ?? {}),
    },
  });
}

export async function addWatchItem(
  watchlistId: string,
  data: { opportunityId?: string; sourceId?: string; listingId?: string; title?: string },
  userId: string,
) {
  await assertWatchlistOwned(userId, watchlistId);
  const item = await prisma.radarWatchItem.create({
    data: {
      watchlistId,
      opportunityId: data.opportunityId,
      sourceId: data.sourceId,
      listingId: data.listingId,
      title: data.title ?? "",
    },
  });
  await prisma.radarWatchlist.update({
    where: { id: watchlistId },
    data: { itemCount: { increment: 1 } },
  });
  return item;
}

export async function captureSnapshot(opportunityId: string) {
  const opp = await prisma.opportunity.findUniqueOrThrow({
    where: { id: opportunityId },
    include: { score: true, source: true },
  });
  const snapshot = snapshotFromOpportunity(opp);
  return prisma.changeSnapshot.create({
    data: {
      opportunityId,
      snapshot: JSON.stringify(snapshot),
    },
  });
}

export async function runChangeDetection(opportunityId: string, watchlistId?: string) {
  const opp = await prisma.opportunity.findUniqueOrThrow({
    where: { id: opportunityId },
    include: { score: true, source: true },
  });

  const previous = await prisma.changeSnapshot.findFirst({
    where: { opportunityId },
    orderBy: { capturedAt: "desc" },
    skip: 1,
  });

  const current = snapshotFromOpportunity(opp);
  await captureSnapshot(opportunityId);

  if (!previous) {
    return createRadarEvent({
      opportunityId,
      watchlistId,
      changeType: "NEW_OPPORTUNITY",
      severity: "USEFUL",
      title: `New: ${opp.title}`,
      summary: `New opportunity detected: ${opp.title}`,
      impact: "New opportunity in watched category",
      recommendation: "Review and assess fit",
      opportunity: opp,
    });
  }

  const before: OpportunitySnapshot = JSON.parse(previous.snapshot);
  const changes = detectChanges(before, current);
  const events = [];

  for (const change of changes) {
    const event = await createRadarEvent({
      opportunityId,
      watchlistId,
      changeType: change.changeType,
      severity: change.severity,
      title: `${change.label} changed: ${opp.title}`,
      summary: `${change.label}: ${change.beforeValue} → ${change.afterValue}`,
      impact: change.impact,
      recommendation: change.recommendation,
      opportunity: opp,
      change,
    });
    events.push(event);
  }

  return events;
}

async function createRadarEvent(data: {
  opportunityId: string;
  watchlistId?: string;
  changeType: RadarChangeType;
  severity: ChangeSeverity;
  title: string;
  summary: string;
  impact: string;
  recommendation: string;
  opportunity: {
    id: string;
    title: string;
    estimatedValue: number;
    deadline?: Date | null;
    effortLevel: string;
    category: string;
    paperworkBurden: number;
    source?: { trustLevel: string; isVerified: boolean } | null;
    score?: { totalScore: number } | null;
  };
  change?: {
    field: string;
    label: string;
    beforeValue: string;
    afterValue: string;
    changeAmount?: number;
  };
}) {
  const settings = await ensureRadarSettings();
  const profile = await getActiveProfileForMatching();

  const rules = await prisma.radarRule.findMany({ where: { isActive: true } });
  const ruleDefs: RadarRuleDef[] = rules.length
    ? rules.map((r) => ({
        name: r.name,
        condition: JSON.parse(r.condition),
        explanation: r.explanation,
      }))
    : DEFAULT_RADAR_RULES;

  const ruleResult = evaluateAllRules(ruleDefs, {
    estimatedValue: data.opportunity.estimatedValue,
    paperworkHours: data.opportunity.paperworkBurden * 0.5,
    isVerified: data.opportunity.source?.isVerified,
    category: data.opportunity.category,
    keywords: [data.opportunity.title],
  });

  if (!ruleResult.passes) return null;

  const match = profile
    ? calculateProfileMatch(profile, opportunityToMatchingInput(data.opportunity as never))
    : undefined;

  const deadlineDays = data.opportunity.deadline
    ? Math.ceil((data.opportunity.deadline.getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : null;

  const priority = prioritizeAlert({
    lootScore: data.opportunity.score?.totalScore ?? 50,
    profileMatch: match?.matchScore ?? 50,
    estimatedValue: data.opportunity.estimatedValue,
    deadlineDays,
    confidence: data.opportunity.source?.isVerified ? 90 : 70,
    projectRelevance: 30,
    sourceTrust: data.opportunity.source?.trustLevel === "VERIFIED" ? 95 : 70,
    historicalSuccess: 50,
    estimatedEffortHours: estimateTimeMinutes(data.opportunity.effortLevel) / 60,
    goalRelevance: match?.matchScore ?? 50,
    changeSeverity: data.severity,
  });

  const recentEvents = await prisma.radarEvent.findMany({
    where: { opportunityId: data.opportunityId, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    select: { title: true },
  });

  if (shouldSuppressDuplicate(data.title, recentEvents.map((e) => e.title))) {
    return null;
  }

  const quietConfig = {
    mode: settings.quietHoursMode,
    startHour: settings.quietStartHour,
    endHour: settings.quietEndHour,
    emergencyOnly: settings.emergencyOnly,
  };

  const suppressed = !shouldDeliverAlert(quietConfig, data.severity);

  const event = await prisma.radarEvent.create({
    data: {
      watchlistId: data.watchlistId,
      opportunityId: data.opportunityId,
      changeType: data.changeType,
      severity: data.severity,
      priorityScore: priority.score,
      title: data.title,
      summary: data.summary,
      recommendation: priority.recommendation,
      impact: data.impact,
      isSuppressed: suppressed,
      isDelivered: !suppressed,
    },
  });

  if (data.change) {
    await prisma.opportunityDiff.create({
      data: {
        opportunityId: data.opportunityId,
        radarEventId: event.id,
        field: data.change.field,
        label: data.change.label,
        beforeValue: data.change.beforeValue,
        afterValue: data.change.afterValue,
        changeAmount: data.change.changeAmount,
        impact: data.impact,
        diffType: diffTypeForField(data.change.field, data.change.beforeValue, data.change.afterValue),
      },
    });
  }

  if (!suppressed) {
    await prisma.alertHistory.create({
      data: {
        radarEventId: event.id,
        channel: "in_app",
        digestMode: settings.digestMode,
      },
    });

    const oppOwner = await prisma.opportunity.findUnique({
      where: { id: data.opportunityId },
      select: { userId: true },
    });
    if (oppOwner) {
      const priority =
        data.severity === "CRITICAL"
          ? "CRITICAL"
          : data.severity === "IMPORTANT"
            ? "HIGH"
            : "MEDIUM";
      await publishNotification({
        userId: oppOwner.userId,
        profileId: profile?.id ?? null,
        type: "RADAR_CHANGE_DETECTED",
        category: "RADAR",
        priority,
        title: data.title,
        message: data.summary,
        source: { type: "RADAR_EVENT", id: event.id },
        action: { label: "View change", url: `/radar/diff/${event.id}` },
        dedupe: { key: `radar:${event.id}` },
        opportunityId: data.opportunityId,
      });
    }
  }

  if (data.watchlistId) {
    await prisma.radarWatchlist.update({
      where: { id: data.watchlistId },
      data: { alertCount: { increment: 1 }, lastCheckedAt: new Date() },
    });
  }

  return event;
}

export async function scanAllWatchlists(profileId?: string | null) {
  const { userId } = await requireProfileScope(profileId);
  const watchlists = await getWatchlists(profileId);
  let eventsCreated = 0;

  for (const wl of watchlists.filter((w) => w.isActive)) {
    let where;

    if (wl.savedSearchId) {
      try {
        const search = await getSavedSearch(userId, wl.savedSearchId);
        where = buildOpportunityWhere(userId, search.filters, search.queryText);
      } catch {
        continue;
      }
    } else {
      const filters = JSON.parse(wl.filters || "{}") as Record<string, unknown>;
      where = { userId } as Record<string, unknown>;
      if (wl.category) where.category = wl.category;
      if (filters.minValue) where.estimatedValue = { gte: filters.minValue };
    }

    const opportunities = await prisma.opportunity.findMany({
      where,
      include: { score: true, source: true },
      take: 50,
      orderBy: { updatedAt: "desc" },
    });

    for (const opp of opportunities) {
      const events = await runChangeDetection(opp.id, wl.id);
      if (events) {
        if (Array.isArray(events)) eventsCreated += events.filter(Boolean).length;
        else eventsCreated += 1;
      }
    }
  }

  return { eventsCreated, watchlistsScanned: watchlists.length };
}

export async function getWatchtowerDashboard(profileId?: string | null) {
  await seedRadarData();
  const { profileId: pid } = await requireProfileScope(profileId);
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const watchlists = await getWatchlists(pid);
  const watchlistIds = watchlists.map((w) => w.id);
  const eventScope =
    watchlistIds.length > 0 ? { watchlistId: { in: watchlistIds } } : { watchlistId: { in: [] as string[] } };

  const [
    highPriorityAlerts,
    recentChanges,
    legendary,
    reopened,
    priceDrops,
    upcomingDeadlines,
    recentlyClosed,
    trendingSources,
    settings,
    trends,
    missed,
  ] = await Promise.all([
    prisma.radarEvent.findMany({
      where: { ...eventScope, severity: { in: ["CRITICAL", "IMPORTANT"] }, isSuppressed: false },
      include: { opportunity: { include: { score: true } }, diffs: true },
      orderBy: { priorityScore: "desc" },
      take: 10,
    }),
    prisma.radarEvent.findMany({
      where: { ...eventScope, createdAt: { gte: weekAgo } },
      include: { opportunity: true, diffs: true },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.opportunity.findMany({
      where: { score: { totalScore: { gte: 90 } } },
      include: { score: true },
      take: 5,
      orderBy: { estimatedValue: "desc" },
    }),
    prisma.radarEvent.findMany({
      where: { ...eventScope, changeType: "PROGRAM_REOPENED" },
      include: { opportunity: true },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
    prisma.radarEvent.findMany({
      where: { ...eventScope, changeType: "PRICE_REDUCED" },
      include: { opportunity: true },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
    prisma.opportunity.findMany({
      where: { deadline: { gte: new Date(), lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } },
      take: 8,
      orderBy: { deadline: "asc" },
    }),
    prisma.radarEvent.findMany({
      where: { ...eventScope, changeType: "PROGRAM_CLOSED" },
      include: { opportunity: true },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
    prisma.source.findMany({
      orderBy: { popularity: "desc" },
      take: 5,
    }),
    ensureRadarSettings(pid),
    prisma.radarTrend.findMany({ where: whereProfileOwned(pid), orderBy: { recordedAt: "desc" }, take: 5 }),
    getMissedOpportunities(pid),
  ]);

  const inactiveWatchlists = watchlists.filter(
    (w) => !w.isActive || (w.lastCheckedAt && w.lastCheckedAt < weekAgo),
  );

  return {
    watchlists,
    highPriorityAlerts: rankAlerts(highPriorityAlerts),
    recentChanges,
    legendary,
    reopened,
    priceDrops,
    upcomingDeadlines,
    recentlyClosed,
    trendingSources,
    inactiveWatchlists,
    trends,
    missed,
    settings,
    stats: {
      totalWatchlists: watchlists.length,
      activeWatchlists: watchlists.filter((w) => w.isActive).length,
      unreadAlerts: highPriorityAlerts.filter((a) => !a.isRead).length,
      recentChangeCount: recentChanges.length,
    },
  };
}

export async function getEventDiff(eventId: string) {
  return prisma.radarEvent.findUniqueOrThrow({
    where: { id: eventId },
    include: {
      diffs: true,
      opportunity: { include: { score: true, source: true } },
      watchlist: true,
    },
  });
}

export async function getMissedOpportunities(profileId?: string | null): Promise<MissedOpportunity[]> {
  const { userId } = await requireProfileScope(profileId);
  const missed: MissedOpportunity[] = [];
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 14);

  const expired = await prisma.opportunity.findMany({
    where: {
      deadline: { lt: new Date(), gte: weekAgo },
      savedLoot: { userId, status: { notIn: ["WON", "APPLYING"] } },
    },
    include: { savedLoot: true },
    take: 10,
  });

  for (const opp of expired) {
    missed.push({
      opportunityId: opp.id,
      title: opp.title,
      reason: opp.savedLoot ? `Status was ${opp.savedLoot.status} when deadline passed` : "Not tracked before expiration",
      expiredAt: opp.deadline,
      potentialValue: opp.estimatedValue,
      followUp: "Check if program accepts late applications or has a new cycle",
    });
  }

  const ignored = await prisma.opportunity.findMany({
    where: {
      userId,
      score: { totalScore: { gte: 80 } },
      savedLoot: null,
      updatedAt: { gte: weekAgo },
    },
    include: { score: true },
    take: 5,
  });

  for (const opp of ignored) {
    missed.push({
      opportunityId: opp.id,
      title: opp.title,
      reason: "High-score opportunity was not added to pipeline",
      expiredAt: opp.deadline,
      potentialValue: opp.estimatedValue,
      followUp: "Review now — may still be available",
    });
  }

  return missed;
}

export async function generateRadarDigest(profileId?: string | null, mode?: DigestMode) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const settings = await ensureRadarSettings(pid);
  const digestMode = mode ?? settings.digestMode;
  const watchlists = await getWatchlists(pid);
  const watchlistIds = watchlists.map((w) => w.id);

  const lastDigest = await prisma.radarDigest.findFirst({
    where: { profileId: pid, digestMode },
    orderBy: { createdAt: "desc" },
  });

  if (!shouldDeliverDigest(digestMode, lastDigest?.deliveredAt ?? null)) {
    return null;
  }

  const events = await prisma.radarEvent.findMany({
    where: {
      ...(watchlistIds.length > 0
        ? { watchlistId: { in: watchlistIds } }
        : { watchlistId: { in: [] as string[] } }),
      isSuppressed: false,
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
    orderBy: { priorityScore: "desc" },
    take: 50,
  });

  const missed = await getMissedOpportunities(pid);
  const trends = await prisma.radarTrend.count();

  const content = generateDigest(
    digestMode,
    events.map((e) => ({
      title: e.title,
      severity: e.severity,
      recommendation: e.recommendation,
      priorityScore: e.priorityScore,
    })),
    missed.length,
    trends,
  );

  return prisma.radarDigest.create({
    data: {
      profileId: pid,
      digestMode,
      title: content.title,
      content: JSON.stringify(content),
      summary: content.summary,
      eventCount: content.events.length,
      deliveredAt: new Date(),
    },
  });
}

export async function updateRadarSettings(
  updates: Partial<{
    digestMode: DigestMode;
    quietHoursMode: QuietHoursMode;
    quietStartHour: number;
    quietEndHour: number;
    minValueThreshold: number;
    maxDistanceMiles: number;
    maxPaperworkHours: number;
    verifiedOnly: boolean;
    emergencyOnly: boolean;
  }>,
  profileId?: string | null,
) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const settings = await ensureRadarSettings(pid);
  return prisma.radarSettings.update({
    where: { id: settings.id },
    data: updates,
  });
}

export async function createRadarRule(data: {
  name: string;
  condition: Record<string, unknown>;
  explanation: string;
  watchlistId?: string;
  profileId?: string | null;
}) {
  const { profileId: pid } = await requireProfileScope(data.profileId);
  return prisma.radarRule.create({
    data: {
      profileId: pid,
      watchlistId: data.watchlistId,
      name: data.name,
      condition: JSON.stringify(data.condition),
      explanation: data.explanation,
    },
  });
}

export async function getRadarRules(profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  return prisma.radarRule.findMany({
    where: whereProfileOwned(pid),
    orderBy: { priority: "desc" },
  });
}

export async function markRadarEventRead(eventId: string) {
  return prisma.radarEvent.update({
    where: { id: eventId },
    data: { isRead: true },
  });
}

export async function computeTrends(profileId?: string | null) {
  const { profileId: pid } = await requireProfileScope(profileId);
  const opportunities = await prisma.opportunity.findMany({
    select: { estimatedValue: true, category: true, createdAt: true },
    orderBy: { createdAt: "asc" },
    take: 500,
  });

  const byCategory = new Map<string, Array<{ date: Date; value: number }>>();
  for (const opp of opportunities) {
    const list = byCategory.get(opp.category) ?? [];
    list.push({ date: opp.createdAt, value: opp.estimatedValue });
    byCategory.set(opp.category, list);
  }

  const trends = [];
  for (const [category, points] of byCategory) {
    const trend = calculateTrend(points, "funding", category);
    if (trend) {
      const record = await prisma.radarTrend.create({
        data: {
          profileId: pid,
          category,
          metric: trend.metric,
          direction: trend.direction,
          observationType: trend.observationType,
          title: trend.title,
          description: trend.description,
          value: trend.value,
          changePercent: trend.changePercent,
        },
      });
      trends.push(record);
    }

    const seasonal = detectSeasonalPattern(points, category);
    if (seasonal) {
      const record = await prisma.radarTrend.create({
        data: {
          profileId: pid,
          category,
          metric: seasonal.metric,
          direction: seasonal.direction,
          observationType: seasonal.observationType,
          title: seasonal.title,
          description: seasonal.description,
          value: seasonal.value,
          changePercent: seasonal.changePercent,
        },
      });
      trends.push(record);
    }
  }

  return trends;
}

export async function seedRadarData() {
  const watchlistCount = await prisma.radarWatchlist.count();
  if (watchlistCount > 0) return;

  const { userId } = await requireProfileScope();

  for (const wl of DEFAULT_WATCHLISTS) {
    const watchlist = await createWatchlist({
      name: wl.name,
      description: wl.description,
      category: wl.category,
      filters: { category: wl.category },
    });

    const opps = await prisma.opportunity.findMany({
      where: { category: wl.category as never },
      take: 3,
    });

    for (const opp of opps) {
      await addWatchItem(watchlist.id, { opportunityId: opp.id, title: opp.title }, userId);
      await captureSnapshot(opp.id);
    }
  }

  for (const rule of DEFAULT_RADAR_RULES) {
    await createRadarRule({
      name: rule.name,
      condition: rule.condition,
      explanation: rule.explanation,
    });
  }

  await ensureRadarSettings();

  const opps = await prisma.opportunity.findMany({ include: { score: true, source: true }, take: 5 });
  for (const opp of opps) {
    if (opp.estimatedValue > 10000) {
      const prev = snapshotFromOpportunity(opp);
      const modified = { ...prev, estimatedValue: opp.estimatedValue + 15000 };
      await prisma.changeSnapshot.create({
        data: { opportunityId: opp.id, snapshot: JSON.stringify(prev) },
      });
      const changes = detectChanges(prev, modified);
      for (const change of changes) {
        await createRadarEvent({
          opportunityId: opp.id,
          changeType: change.changeType,
          severity: change.severity,
          title: `${change.label} changed: ${opp.title}`,
          summary: change.impact,
          impact: change.impact,
          recommendation: change.recommendation,
          opportunity: opp,
          change,
        });
      }
    }
  }

  await computeTrends();
}

export { DEFAULT_WATCHLISTS, DEFAULT_RADAR_RULES };
