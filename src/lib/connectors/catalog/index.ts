import type { ConnectorCapability } from "./capabilities";
import { CONNECTOR_CAPABILITIES } from "./capabilities";
import type { CanonicalCollectionMethod } from "./collection-methods";
import { CANONICAL_COLLECTION_METHODS } from "./collection-methods";
import type { ConnectorDefinition } from "./schema";
import { CONNECTOR_REGISTRY_VERSION } from "./schema";
import { CONNECTOR_DEFINITIONS } from "./definitions";
import { validateAllDefinitions } from "./validation";
import {
  assertConnectorExecutionAllowed,
  ConnectorComplianceError,
  definitionAllowsAutomaticExecution,
} from "./compliance";

export {
  CONNECTOR_REGISTRY_VERSION,
  CONNECTOR_DEFINITIONS,
  CONNECTOR_CAPABILITIES,
  CANONICAL_COLLECTION_METHODS,
  assertConnectorExecutionAllowed,
  ConnectorComplianceError,
  definitionAllowsAutomaticExecution,
  validateAllDefinitions,
};
export type { ConnectorDefinition, ConnectorCapability, CanonicalCollectionMethod };

const byKey = new Map(CONNECTOR_DEFINITIONS.map((d) => [d.key, d]));
const byLegacyRegistry = new Map(
  CONNECTOR_DEFINITIONS.filter((d) => d.legacyRegistryId).map((d) => [d.legacyRegistryId!, d]),
);
const byLegacySource = new Map(
  CONNECTOR_DEFINITIONS.filter((d) => d.legacySourceId).map((d) => [d.legacySourceId!, d]),
);

export function getConnectorDefinition(connectorKey: string): ConnectorDefinition | undefined {
  return (
    byKey.get(connectorKey) ??
    byLegacyRegistry.get(connectorKey) ??
    byLegacySource.get(connectorKey)
  );
}

export function listConnectorDefinitions(): ConnectorDefinition[] {
  return [...CONNECTOR_DEFINITIONS];
}

export function listConnectorsByCapability(capability: ConnectorCapability): ConnectorDefinition[] {
  return CONNECTOR_DEFINITIONS.filter((d) => d.capabilities.includes(capability));
}

export function resolveConnectorKey(idOrKey: string): string | undefined {
  return getConnectorDefinition(idOrKey)?.key;
}

/** @deprecated Use getConnectorDefinition with connectorKey */
export function getConnectorDefinitionByLegacyRegistryId(registryId: string): ConnectorDefinition | undefined {
  return byLegacyRegistry.get(registryId);
}

// Fail fast on invalid registry
const validationErrors = validateAllDefinitions();
if (validationErrors.length > 0 && process.env.NODE_ENV !== "test") {
  console.warn("[connector-registry] validation warnings:", validationErrors.slice(0, 5));
}
