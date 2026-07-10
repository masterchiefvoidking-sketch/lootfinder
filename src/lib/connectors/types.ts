import type {
  IntegrationCategory,
  ConnectorAuthMethod,
  SyncDirection,
  ConnectorSyncFrequency,
  HubConnectorStatus,
  PermissionScope,
} from "@/generated/prisma/client";

export type {
  IntegrationCategory,
  ConnectorAuthMethod,
  SyncDirection,
  ConnectorSyncFrequency,
  HubConnectorStatus,
  PermissionScope,
};

export interface ConnectorDefinition {
  registryId: string;
  name: string;
  version: string;
  provider: string;
  category: IntegrationCategory;
  authMethod: ConnectorAuthMethod;
  defaultPermissions: PermissionScope[];
  supportedFeatures: string[];
  syncDirection: SyncDirection;
  defaultFrequency: ConnectorSyncFrequency;
  description: string;
  isReadOnly: boolean;
  requiresExplicitApproval: boolean;
  termsUrl?: string;
}

export interface PermissionGrant {
  scope: PermissionScope;
  explanation: string;
  readOnly: boolean;
}

export interface SyncResult {
  recordsFound: number;
  recordsImported: number;
  recordsSkipped: number;
  recordsFailed: number;
  duplicates: number;
  conflicts: number;
  latencyMs: number;
}

export interface HealthMetrics {
  status: string;
  uptimePercent: number;
  authFailures: number;
  expiredTokens: number;
  apiErrors: number;
  importFailures: number;
  syncLatencyMs: number;
  dataFreshnessHours: number;
  healthScore: number;
}

export interface MappingRuleDef {
  sourceField: string;
  targetType: string;
  targetField: string;
  transform?: string;
  isActive?: boolean;
}

export interface ImportRecordInput {
  externalId: string;
  recordType: string;
  title: string;
  rawData: Record<string, unknown>;
}

export interface ActivityEntry {
  activityType: string;
  title: string;
  description: string;
  metadata?: Record<string, unknown>;
}

export const HUB_DISCLAIMER =
  "All integrations are user-authorized, read-only by default, permission-scoped, and revocable. No connector submits applications, makes purchases, or modifies third-party accounts without explicit approval.";

export const PERMISSION_LABELS: Record<PermissionScope, string> = {
  READ_CALENDAR: "Read calendar events",
  WRITE_CALENDAR: "Create calendar reminders",
  READ_EMAIL: "Read email messages",
  READ_EMAIL_LABELS: "Monitor specific email folders/labels",
  READ_FILES: "Read files from cloud storage",
  WRITE_FILES: "Store exports in cloud storage",
  READ_TRANSACTIONS: "Read transaction history",
  READ_ACCOUNTING: "Read accounting records",
  READ_MARKETPLACE: "Read marketplace saved searches",
  IMPORT_DATA: "Import data into LootFinder",
  EXPORT_DATA: "Export data from LootFinder",
};

export const CATEGORY_LABELS: Record<IntegrationCategory, string> = {
  PRODUCTIVITY: "Productivity",
  EMAIL: "Email",
  CLOUD_STORAGE: "Cloud Storage",
  ACCOUNTING: "Accounting",
  BANKING: "Banking",
  MARKETPLACE: "Marketplace",
  GOVERNMENT: "Government Programs",
  FILE_IMPORT: "File Import",
};
