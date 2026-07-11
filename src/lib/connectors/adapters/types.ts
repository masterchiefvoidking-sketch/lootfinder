import type { CanonicalCollectionMethod } from "../catalog/collection-methods";
import type { ConnectorDefinition } from "../catalog/schema";

export interface ConnectorConfigurationValidation {
  valid: boolean;
  errors: string[];
}

export interface ConnectorExecutionContext {
  userId: string;
  installationId: string;
  connectorKey: string;
  definition: ConnectorDefinition;
  collectionMethod: CanonicalCollectionMethod;
  configuration: Record<string, unknown>;
  executionType: "MANUAL_SYNC" | "IMPORT" | "TEST";
  isProduction: boolean;
  limits: {
    maxRecords: number;
    maxInputBytes: number;
  };
}

export interface ConnectorExecutionResult {
  recordsSeen: number;
  recordsImported: number;
  recordsRejected: number;
  recordsDuplicated: number;
  isSynthetic: boolean;
  errorCode?: string | null;
  errorSummary?: string | null;
}

export interface ConnectorAdapter {
  connectorKey: string;
  validateConfiguration(configuration: unknown): Promise<ConnectorConfigurationValidation>;
  execute(context: ConnectorExecutionContext): Promise<ConnectorExecutionResult>;
}
