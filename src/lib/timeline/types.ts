import type {
  ActivityEventCategory,
  ActivityEventSeverity,
  ActivityEventPriority,
  ActivityEventVisibility,
  ActivityEventStatus,
} from "@/generated/prisma/client";
import { ACTIVITY_EVENT_SCHEMA_VERSION } from "./version";

export type {
  ActivityEventCategory,
  ActivityEventSeverity,
  ActivityEventPriority,
  ActivityEventVisibility,
  ActivityEventStatus,
};

export interface RelatedObject {
  type: string;
  id: string;
  label?: string;
}

export interface ActivityAttachment {
  type: string;
  label: string;
  url?: string;
}

export interface PublishTimelineEventInput {
  userId: string;
  profileId?: string | null;
  category: ActivityEventCategory;
  eventType: string;
  title: string;
  subtitle?: string;
  summary?: string;
  descriptionMd?: string;
  severity?: ActivityEventSeverity;
  priority?: ActivityEventPriority;
  visibility?: ActivityEventVisibility;
  tags?: string[];
  source?: { type: string; id: string };
  relatedObjects?: RelatedObject[];
  threadId?: string;
  correlationId?: string;
  requestId?: string;
  sessionId?: string;
  deepLink?: string;
  undoToken?: string;
  aiContext?: Record<string, unknown>;
  attachments?: ActivityAttachment[];
  metadata?: Record<string, unknown>;
  publisher: string;
}

export interface ActivityEventRecord {
  id: string;
  userId: string;
  profileId: string | null;
  category: ActivityEventCategory;
  eventType: string;
  severity: ActivityEventSeverity;
  priority: ActivityEventPriority;
  visibility: ActivityEventVisibility;
  status: ActivityEventStatus;
  title: string;
  subtitle: string;
  summary: string;
  descriptionMd: string;
  tags: string[];
  sourceType: string;
  sourceId: string;
  relatedObjects: RelatedObject[];
  threadId: string | null;
  correlationId: string | null;
  deepLink: string | null;
  publisher: string;
  schemaVersion: string;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TimelineSearchFilters {
  category?: ActivityEventCategory;
  severity?: ActivityEventSeverity;
  status?: ActivityEventStatus;
  eventType?: string;
  correlationId?: string;
  threadId?: string;
  sourceType?: string;
  sourceId?: string;
  q?: string;
  tags?: string[];
  favoritesOnly?: boolean;
  pinnedOnly?: boolean;
  from?: Date;
  to?: Date;
}

export interface RenderedActivityEvent {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  category: ActivityEventCategory;
  eventType: string;
  severity: ActivityEventSeverity;
  badges: string[];
  metrics: Array<{ label: string; value: string }>;
  actions: Array<{ label: string; href: string }>;
  deepLink?: string | null;
  createdAt: Date;
}

export const DEFAULT_PUBLISH_VERSION = ACTIVITY_EVENT_SCHEMA_VERSION;
