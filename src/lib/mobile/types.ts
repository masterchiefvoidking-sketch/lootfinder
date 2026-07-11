import type { FieldCaptureType, FieldConflictResolution, FieldSyncStatus } from "@/generated/prisma/client";

export const MOBILE_VERSION = "mobile-field-v1";

export type OfflineMutationType =
  | "field_capture"
  | "note"
  | "task_update"
  | "reminder"
  | "document_metadata";

export type OfflineMutationStatus = "queued" | "syncing" | "synced" | "conflict" | "failed";

export interface OfflineMutation {
  id: string;
  clientMutationId: string;
  type: OfflineMutationType;
  payload: Record<string, unknown>;
  status: OfflineMutationStatus;
  attempts: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FieldCapturePayload {
  captureType: FieldCaptureType;
  title: string;
  notes?: string;
  ocrText?: string;
  metadata?: Record<string, unknown>;
  opportunityId?: string;
  projectId?: string;
  createOpportunity?: boolean;
  localVersion: number;
}

export interface SyncConflictRecord {
  id: string;
  clientMutationId: string;
  fieldCaptureId?: string;
  localPayload: FieldCapturePayload;
  serverPayload: FieldCapturePayload;
  resolution: FieldConflictResolution;
  explanation: string;
  createdAt: string;
}

export interface SyncEngineState {
  online: boolean;
  syncing: boolean;
  lastSyncAt: string | null;
  pendingCount: number;
  conflictCount: number;
  failedCount: number;
  batteryLow: boolean;
  connectionType: string;
}

export interface CachedOpportunity {
  id: string;
  title: string;
  category: string;
  estimatedValue: number;
  deadline: string | null;
  cachedAt: string;
}

export interface CachedProject {
  id: string;
  name: string;
  status: string;
  cachedAt: string;
}

export interface CachedTimelineItem {
  id: string;
  title: string;
  eventType: string;
  createdAt: string;
}

export interface OfflineCacheBundle {
  version: string;
  opportunities: CachedOpportunity[];
  projects: CachedProject[];
  timeline: CachedTimelineItem[];
  recentCaptures: Array<{ id: string; title: string; captureType: string; createdAt: string }>;
  cachedAt: string;
}

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  capturedAt: string;
}

export interface VoiceCaptureMeta {
  durationMs: number;
  mimeType: string;
  transcript?: string;
  audioRef: string;
}

export interface PushNotificationTopic {
  id: string;
  label: string;
  enabled: boolean;
  description: string;
}

export interface MobileSearchResult {
  type: "opportunity" | "project" | "timeline" | "capture" | "document";
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  offline: boolean;
}

export interface FieldDashboardData {
  version: string;
  sync: SyncEngineState;
  todayPriorities: Array<{ id: string; title: string; reason: string; href: string }>;
  expiringDeadlines: Array<{ id: string; title: string; dueAt: string }>;
  openTasks: Array<{ id: string; title: string; projectId?: string }>;
  recentCaptures: Array<{ id: string; title: string; captureType: string; syncStatus: FieldSyncStatus }>;
  nearbyHints: Array<{ label: string; distanceMiles?: number }>;
  quickActionCount: number;
}
