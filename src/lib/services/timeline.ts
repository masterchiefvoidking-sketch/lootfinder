import { prisma } from "@/lib/prisma";
import { publishTimelineEvent } from "@/lib/timeline/bus";
import { getEventTypeDefinition, LEGACY_TIMELINE_TYPE_MAP } from "@/lib/timeline/catalog";
import { listTimelineEvents } from "@/lib/timeline/service";
import { threadIdFor } from "@/lib/timeline/correlate";

export type TimelineEventType = keyof typeof LEGACY_TIMELINE_TYPE_MAP;

/**
 * Canonical publish path for opportunity-scoped legacy timeline events.
 * Resolves userId from the opportunity and publishes through the event bus.
 */
export async function recordTimelineEvent(
  opportunityId: string,
  type: TimelineEventType,
  description: string,
  metadata?: Record<string, unknown>,
) {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    select: { userId: true, title: true },
  });
  if (!opportunity) {
    throw new Error(`Opportunity not found: ${opportunityId}`);
  }

  const eventType = LEGACY_TIMELINE_TYPE_MAP[type];
  const def = getEventTypeDefinition(eventType);
  if (!def) {
    throw new Error(`Unmapped legacy timeline type: ${type}`);
  }

  return publishTimelineEvent({
    userId: opportunity.userId,
    category: def.category,
    eventType,
    title: def.titleTemplate.replace("{title}", opportunity.title),
    summary: description,
    descriptionMd: description,
    source: { type: "opportunity", id: opportunityId },
    publisher: "opportunity",
    metadata: metadata ?? {},
    relatedObjects: [{ type: "opportunity", id: opportunityId }],
    threadId: threadIdFor("opportunity", opportunityId),
    deepLink: `/opportunities/${opportunityId}`,
  });
}

/** User-scoped recent activity (canonical ActivityEvent). */
export async function getRecentTimeline(userId: string, limit = 20) {
  const { items } = await listTimelineEvents(userId, { limit });
  return items;
}

/** Opportunity thread from canonical activity events. */
export async function getOpportunityTimeline(userId: string, opportunityId: string) {
  const { items } = await listTimelineEvents(userId, {
    filters: { sourceType: "opportunity", sourceId: opportunityId },
    limit: 100,
  });
  return items;
}
