import { z } from "zod";
import type { ConnectorCapability } from "./capabilities";
import type { CanonicalCollectionMethod } from "./collection-methods";

export const CONNECTOR_REGISTRY_VERSION = "connector-registry-v1";

export const CONNECTOR_DEFINITION_STATUSES = [
  "ACTIVE",
  "MANUAL_ONLY",
  "EXPERIMENTAL",
  "MOCK",
  "DISABLED",
  "DEPRECATED",
  "BLOCKED",
] as const;

export type ConnectorDefinitionStatus = (typeof CONNECTOR_DEFINITION_STATUSES)[number];

export const CONNECTOR_TRUST_LEVELS = ["VERIFIED", "HIGH", "MEDIUM", "LOW", "UNKNOWN"] as const;
export type ConnectorTrustLevel = (typeof CONNECTOR_TRUST_LEVELS)[number];

export const CONNECTOR_RESOURCE_TYPES = [
  "OPPORTUNITIES",
  "SOURCES",
  "DOCUMENTS",
  "LISTINGS",
  "CALENDAR",
  "EMAIL",
  "TRANSACTIONS",
] as const;
export type ConnectorResourceType = (typeof CONNECTOR_RESOURCE_TYPES)[number];

export const CONNECTOR_AUTH_TYPES = [
  "NONE",
  "OAUTH2",
  "API_KEY",
  "LOCAL_FOLDER",
  "SERVICE_ACCOUNT",
] as const;
export type ConnectorAuthenticationType = (typeof CONNECTOR_AUTH_TYPES)[number];

export const CONNECTOR_SYNC_DIRECTIONS = ["INBOUND", "OUTBOUND", "BIDIRECTIONAL"] as const;
export type ConnectorSyncDirection = (typeof CONNECTOR_SYNC_DIRECTIONS)[number];

export const CONNECTOR_COMPLIANCE_STATUSES = [
  "APPROVED",
  "APPROVED_MANUAL_ONLY",
  "REVIEW_REQUIRED",
  "UNKNOWN",
  "PROHIBITED",
] as const;
export type ConnectorComplianceStatus = (typeof CONNECTOR_COMPLIANCE_STATUSES)[number];

export const CONNECTOR_CREDENTIAL_POLICIES = [
  "NOT_REQUIRED",
  "NOT_CONFIGURED",
  "PLACEHOLDER_ONLY",
  "BLOCKED_IN_PRODUCTION",
  "EXTERNALLY_MANAGED",
] as const;
export type ConnectorCredentialPolicy = (typeof CONNECTOR_CREDENTIAL_POLICIES)[number];

export const CONNECTOR_HEALTH_STRATEGIES = [
  "EXECUTION_BASED",
  "CONFIGURATION_ONLY",
  "STATIC_MOCK",
] as const;
export type ConnectorHealthStrategy = (typeof CONNECTOR_HEALTH_STRATEGIES)[number];

export interface ConnectorComplianceDefinition {
  status: ConnectorComplianceStatus;
  allowedMethods: CanonicalCollectionMethod[];
  prohibitedMethods: CanonicalCollectionMethod[];
  termsUrl?: string | null;
  reviewedAt?: string | null;
  reviewNotes?: string | null;
  ratePolicy?: {
    minimumIntervalMinutes?: number;
    maximumRequestsPerRun?: number;
  };
  requiresUserAuthorization: boolean;
  requiresManualReview: boolean;
}

export interface ConnectorDefinition {
  key: string;
  version: string;
  name: string;
  provider: string;
  description: string;
  status: ConnectorDefinitionStatus;
  trustLevel: ConnectorTrustLevel;
  resourceTypes: ConnectorResourceType[];
  capabilities: ConnectorCapability[];
  collectionMethods: CanonicalCollectionMethod[];
  authentication: ConnectorAuthenticationType;
  syncDirection: ConnectorSyncDirection;
  compliance: ConnectorComplianceDefinition;
  parserKey?: string | null;
  healthStrategy: ConnectorHealthStrategy;
  supportsIncrementalSync: boolean;
  supportsManualSync: boolean;
  supportsScheduledSync: boolean;
  minimumCheckIntervalMinutes?: number | null;
  configurationSchemaKey?: string | null;
  credentialPolicy: ConnectorCredentialPolicy;
  documentationPath?: string | null;
  /** Legacy hub registryId for migration */
  legacyRegistryId?: string | null;
  /** Legacy source connector id */
  legacySourceId?: string | null;
}

export const connectorDefinitionSchema = z
  .object({
    key: z.string().regex(/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/),
    version: z.string(),
    name: z.string().min(1),
    provider: z.string().min(1),
    description: z.string(),
    status: z.enum(CONNECTOR_DEFINITION_STATUSES),
    trustLevel: z.enum(CONNECTOR_TRUST_LEVELS),
    resourceTypes: z.array(z.enum(CONNECTOR_RESOURCE_TYPES)).min(1),
    capabilities: z.array(z.string()).min(1),
    collectionMethods: z.array(z.string()).min(1),
    authentication: z.enum(CONNECTOR_AUTH_TYPES),
    syncDirection: z.enum(CONNECTOR_SYNC_DIRECTIONS),
    compliance: z.object({
      status: z.enum(CONNECTOR_COMPLIANCE_STATUSES),
      allowedMethods: z.array(z.string()),
      prohibitedMethods: z.array(z.string()),
      termsUrl: z.string().nullable().optional(),
      reviewedAt: z.string().nullable().optional(),
      reviewNotes: z.string().nullable().optional(),
      ratePolicy: z
        .object({
          minimumIntervalMinutes: z.number().optional(),
          maximumRequestsPerRun: z.number().optional(),
        })
        .optional(),
      requiresUserAuthorization: z.boolean(),
      requiresManualReview: z.boolean(),
    }),
    parserKey: z.string().nullable().optional(),
    healthStrategy: z.enum(CONNECTOR_HEALTH_STRATEGIES),
    supportsIncrementalSync: z.boolean(),
    supportsManualSync: z.boolean(),
    supportsScheduledSync: z.boolean(),
    minimumCheckIntervalMinutes: z.number().nullable().optional(),
    configurationSchemaKey: z.string().nullable().optional(),
    credentialPolicy: z.enum(CONNECTOR_CREDENTIAL_POLICIES),
    documentationPath: z.string().nullable().optional(),
    legacyRegistryId: z.string().nullable().optional(),
    legacySourceId: z.string().nullable().optional(),
  })
  .strict();

export type ConnectorExecutionType = "MANUAL_SYNC" | "SCHEDULED_SYNC" | "IMPORT" | "TEST" | "PREVIEW";

export type ConnectorCredentialState =
  | "NOT_REQUIRED"
  | "NOT_CONFIGURED"
  | "PLACEHOLDER_ONLY"
  | "BLOCKED_IN_PRODUCTION"
  | "EXTERNALLY_MANAGED";

export type ConnectorHealthStatus =
  | "HEALTHY"
  | "DEGRADED"
  | "ATTENTION_REQUIRED"
  | "BLOCKED"
  | "DISABLED"
  | "MOCK"
  | "UNKNOWN";

export type ConnectorFreshnessStatus = "FRESH" | "STALE" | "NEVER" | "UNKNOWN";

export interface ConnectorHealth {
  status: ConnectorHealthStatus;
  score: number | null;
  configurationValid: boolean;
  complianceValid: boolean;
  credentialValid: boolean;
  adapterAvailable: boolean;
  lastExecutionStatus?: string | null;
  lastSuccessfulAt?: Date | null;
  consecutiveFailures: number;
  freshnessStatus: ConnectorFreshnessStatus;
  reasons: string[];
  recommendedAction?: string | null;
  calculatedAt: Date;
  version: string;
}
