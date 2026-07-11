import type {
  ConnectorComplianceStatus,
  ConnectorDefinition,
  ConnectorDefinitionStatus,
  ConnectorExecutionType,
} from "./schema";
import type { CanonicalCollectionMethod } from "./collection-methods";

export class ConnectorComplianceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly complianceStatus: ConnectorComplianceStatus,
  ) {
    super(message);
    this.name = "ConnectorComplianceError";
  }
}

export interface ConnectorExecutionActor {
  userId: string;
  isSystem?: boolean;
}

export function assertConnectorExecutionAllowed(input: {
  connectorDefinition: ConnectorDefinition;
  executionType: ConnectorExecutionType;
  collectionMethod: CanonicalCollectionMethod;
  actor: ConnectorExecutionActor;
  isProduction?: boolean;
}): void {
  const { connectorDefinition: def, collectionMethod, isProduction } = input;
  const { compliance, status } = def;

  if (status === "BLOCKED") {
    throw new ConnectorComplianceError(
      `Connector ${def.key} is blocked`,
      "COMPLIANCE_BLOCKED",
      "PROHIBITED",
    );
  }

  if (status === "DISABLED" || status === "DEPRECATED") {
    throw new ConnectorComplianceError(
      `Connector ${def.key} is ${status.toLowerCase()}`,
      "CONNECTOR_NOT_FOUND",
      compliance.status,
    );
  }

  if (compliance.status === "PROHIBITED") {
    throw new ConnectorComplianceError(
      "Connector is prohibited by compliance policy",
      "COMPLIANCE_BLOCKED",
      "PROHIBITED",
    );
  }

  if (compliance.status === "UNKNOWN" || compliance.status === "REVIEW_REQUIRED") {
    if (input.executionType !== "TEST" && input.executionType !== "PREVIEW") {
      throw new ConnectorComplianceError(
        "Connector compliance is unresolved — automatic execution blocked",
        "COMPLIANCE_BLOCKED",
        compliance.status,
      );
    }
  }

  if (collectionMethod === "PROHIBITED" || compliance.prohibitedMethods.includes(collectionMethod)) {
    throw new ConnectorComplianceError(
      `Collection method ${collectionMethod} is prohibited`,
      "COMPLIANCE_BLOCKED",
      "PROHIBITED",
    );
  }

  if (!compliance.allowedMethods.includes(collectionMethod)) {
    throw new ConnectorComplianceError(
      `Collection method ${collectionMethod} is not allowed for ${def.key}`,
      "COMPLIANCE_BLOCKED",
      compliance.status,
    );
  }

  if (
    (status === "MANUAL_ONLY" || compliance.status === "APPROVED_MANUAL_ONLY") &&
    input.executionType === "SCHEDULED_SYNC"
  ) {
    throw new ConnectorComplianceError(
      "Manual-only connector cannot run scheduled sync",
      "MANUAL_ONLY",
      compliance.status,
    );
  }

  if (status === "MOCK" && isProduction !== false && process.env.NODE_ENV === "production") {
    throw new ConnectorComplianceError(
      "Mock connectors are disabled in production",
      "COMPLIANCE_BLOCKED",
      compliance.status,
    );
  }

  if (
    def.credentialPolicy === "BLOCKED_IN_PRODUCTION" &&
    process.env.NODE_ENV === "production" &&
    input.executionType !== "TEST"
  ) {
    throw new ConnectorComplianceError(
      "Credentials blocked in production for this connector",
      "CREDENTIAL_BLOCKED_IN_PRODUCTION",
      compliance.status,
    );
  }
}

export function definitionAllowsAutomaticExecution(status: ConnectorDefinitionStatus): boolean {
  return status === "ACTIVE" || status === "EXPERIMENTAL";
}
