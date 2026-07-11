import { publishTimelineEvent } from "./bus";
import type { PublishTimelineEventInput } from "./types";
import { threadIdFor } from "./correlate";

type BasePublish = Pick<
  PublishTimelineEventInput,
  "userId" | "profileId" | "correlationId" | "requestId" | "sessionId" | "metadata" | "deepLink"
>;

export function publishDiscoveryEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    sourceType?: string;
    sourceId?: string;
  },
) {
  const { sourceType, sourceId, ...rest } = input;
  return publishTimelineEvent({
    ...rest,
    category: "DISCOVERY",
    publisher: "discovery",
    source: sourceId ? { type: sourceType ?? "opportunity", id: sourceId } : undefined,
  });
}

export function publishSearchEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    sourceId?: string;
  },
) {
  const { sourceId, ...rest } = input;
  return publishTimelineEvent({
    ...rest,
    category: "SEARCH",
    publisher: "search",
    source: sourceId ? { type: "saved_search", id: sourceId } : undefined,
  });
}

export function publishFundingEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    sourceType?: string;
    sourceId?: string;
    metadata?: Record<string, unknown>;
  },
) {
  const { sourceType, sourceId, ...rest } = input;
  return publishTimelineEvent({
    ...rest,
    category: "FUNDING",
    publisher: "funding",
    source: sourceId ? { type: sourceType ?? "funding_record", id: sourceId } : undefined,
  });
}

export function publishConnectorTimelineEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    connectorId: string;
    metadata?: Record<string, unknown>;
  },
) {
  const { connectorId, ...rest } = input;
  return publishTimelineEvent({
    ...rest,
    category: "CONNECTOR",
    publisher: "connectors",
    source: { type: "connector", id: connectorId },
    threadId: threadIdFor("connector", connectorId),
  });
}

export function publishVerificationTimelineEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    sourceType?: string;
    sourceId?: string;
    metadata?: Record<string, unknown>;
  },
) {
  const { sourceType, sourceId, ...rest } = input;
  return publishTimelineEvent({
    ...rest,
    category: "VERIFICATION",
    publisher: "verification",
    source: sourceId ? { type: sourceType ?? "verification", id: sourceId } : undefined,
  });
}

export function publishNotificationTimelineEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    sourceId?: string;
  },
) {
  const { sourceId, ...rest } = input;
  return publishTimelineEvent({
    ...rest,
    category: "NOTIFICATION",
    publisher: "notifications",
    source: sourceId ? { type: "notification", id: sourceId } : undefined,
  });
}

export function publishRadarTimelineEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    sourceId?: string;
    metadata?: Record<string, unknown>;
  },
) {
  const { sourceId, ...rest } = input;
  return publishTimelineEvent({
    ...rest,
    category: "RADAR",
    publisher: "radar",
    source: sourceId ? { type: "radar", id: sourceId } : undefined,
  });
}

export function publishAutomationTimelineEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    sourceId?: string;
    metadata?: Record<string, unknown>;
  },
) {
  const { sourceId, ...rest } = input;
  return publishTimelineEvent({
    ...rest,
    category: "AUTOMATION",
    publisher: "automation",
    source: sourceId ? { type: "automation", id: sourceId } : undefined,
  });
}

export function publishSecurityTimelineEvent(
  input: BasePublish & {
    eventType: string;
    title: string;
    summary?: string;
    metadata?: Record<string, unknown>;
  },
) {
  return publishTimelineEvent({
    ...input,
    category: "SECURITY",
    publisher: "security",
    source: { type: "security", id: input.userId },
  });
}
