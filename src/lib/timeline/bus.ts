import { prisma } from "@/lib/prisma";
import { assertProfileOwned } from "@/lib/auth/ownership";
import { getEventTypeDefinition } from "./catalog";
import { validatePublishInput } from "./schema";
import { ACTIVITY_EVENT_SCHEMA_VERSION } from "./version";
import type { PublishTimelineEventInput, ActivityEventRecord } from "./types";
import { correlationKey } from "./correlate";

function mapRow(row: {
  id: string;
  userId: string;
  profileId: string | null;
  category: ActivityEventRecord["category"];
  eventType: string;
  severity: ActivityEventRecord["severity"];
  priority: ActivityEventRecord["priority"];
  visibility: ActivityEventRecord["visibility"];
  status: ActivityEventRecord["status"];
  title: string;
  subtitle: string;
  summary: string;
  descriptionMd: string;
  tagsJson: string;
  sourceType: string;
  sourceId: string;
  relatedObjectsJson: string;
  threadId: string | null;
  correlationId: string | null;
  deepLink: string | null;
  publisher: string;
  schemaVersion: string;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
}): ActivityEventRecord {
  return {
    id: row.id,
    userId: row.userId,
    profileId: row.profileId,
    category: row.category,
    eventType: row.eventType,
    severity: row.severity,
    priority: row.priority,
    visibility: row.visibility,
    status: row.status,
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    descriptionMd: row.descriptionMd,
    tags: JSON.parse(row.tagsJson || "[]"),
    sourceType: row.sourceType,
    sourceId: row.sourceId,
    relatedObjects: JSON.parse(row.relatedObjectsJson || "[]"),
    threadId: row.threadId,
    correlationId: row.correlationId,
    deepLink: row.deepLink,
    publisher: row.publisher,
    schemaVersion: row.schemaVersion,
    isFavorite: row.isFavorite,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** Single canonical write path for all timeline/activity events. */
export async function publishTimelineEvent(input: PublishTimelineEventInput): Promise<ActivityEventRecord> {
  const parsed = validatePublishInput(input);
  if (parsed.profileId) await assertProfileOwned(parsed.userId, parsed.profileId);

  const def = getEventTypeDefinition(parsed.eventType)!;
  const corr = correlationKey({ correlationId: parsed.correlationId, source: parsed.source });

  const row = await prisma.activityEvent.create({
    data: {
      userId: parsed.userId,
      profileId: parsed.profileId ?? null,
      category: parsed.category,
      eventType: parsed.eventType,
      severity: parsed.severity ?? def.defaultSeverity,
      priority: parsed.priority ?? def.defaultPriority,
      visibility: parsed.visibility ?? "USER",
      title: parsed.title,
      subtitle: parsed.subtitle ?? "",
      summary: parsed.summary ?? "",
      descriptionMd: parsed.descriptionMd ?? "",
      tagsJson: JSON.stringify(parsed.tags ?? []),
      sourceType: parsed.source?.type ?? "",
      sourceId: parsed.source?.id ?? "",
      relatedObjectsJson: JSON.stringify(parsed.relatedObjects ?? []),
      threadId: parsed.threadId ?? (parsed.source ? `thread_${parsed.source.type}_${parsed.source.id}` : null),
      correlationId: corr ?? null,
      requestId: parsed.requestId ?? null,
      sessionId: parsed.sessionId ?? null,
      deepLink: parsed.deepLink ?? null,
      undoToken: parsed.undoToken ?? null,
      aiContextJson: JSON.stringify(parsed.aiContext ?? {}),
      attachmentsJson: JSON.stringify(parsed.attachments ?? []),
      metadataJson: JSON.stringify(parsed.metadata ?? {}),
      publisher: parsed.publisher,
      schemaVersion: ACTIVITY_EVENT_SCHEMA_VERSION,
    },
  });

  return mapRow(row);
}

export async function publishTimelineEventBatch(inputs: PublishTimelineEventInput[]): Promise<ActivityEventRecord[]> {
  const results: ActivityEventRecord[] = [];
  for (const input of inputs) {
    results.push(await publishTimelineEvent(input));
  }
  return results;
}

export { mapRow as mapActivityEventRecord };
