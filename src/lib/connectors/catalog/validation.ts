import type { ConnectorCapability } from "./capabilities";
import { IMPLEMENTED_CAPABILITIES } from "./capabilities";
import type { ConnectorDefinition } from "./schema";
import { CONNECTOR_DEFINITIONS } from "./definitions";

const ADAPTER_KEYS = new Set([
  "manual.opportunity.csv",
  "manual.opportunity.json",
  "manual.newsletter.paste",
  "source.saved-url.review",
  "manual.opportunity.form",
  "utility-rebates.programs.csv",
]);

export function validateConnectorDefinition(def: ConnectorDefinition): string[] {
  const errors: string[] = [];
  const keys = new Set<string>();

  for (const d of [def]) {
    if (keys.has(d.key)) errors.push(`Duplicate key: ${d.key}`);
    keys.add(d.key);

    if (d.status === "ACTIVE" && !d.supportsManualSync && !d.supportsScheduledSync) {
      errors.push(`${d.key}: ACTIVE but no sync support`);
    }

    for (const cap of d.capabilities) {
      if (d.status === "ACTIVE" && !IMPLEMENTED_CAPABILITIES.has(cap as ConnectorCapability)) {
        if (!["IMPORT_OPPORTUNITIES", "IMPORT_SOURCES"].includes(cap)) {
          errors.push(`${d.key}: ACTIVE claims unimplemented capability ${cap}`);
        }
      }
    }

    if (d.compliance.status === "PROHIBITED" && d.status !== "BLOCKED") {
      errors.push(`${d.key}: PROHIBITED compliance requires BLOCKED status`);
    }
  }

  return errors;
}

export function validateAllDefinitions(): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const def of CONNECTOR_DEFINITIONS) {
    errors.push(...validateConnectorDefinition(def));
    if (seen.has(def.key)) errors.push(`Duplicate canonical key: ${def.key}`);
    seen.add(def.key);
  }

  for (const def of CONNECTOR_DEFINITIONS) {
    if (
      (def.status === "ACTIVE" || def.status === "MANUAL_ONLY") &&
      def.supportsManualSync &&
      !ADAPTER_KEYS.has(def.key) &&
      !def.legacyRegistryId?.startsWith("file-import")
    ) {
      // manual-only source connectors use import-queue paths
      if (!def.legacySourceId && def.status === "ACTIVE") {
        errors.push(`${def.key}: missing adapter registration`);
      }
    }
  }

  return errors;
}

export function detectDuplicateKeys(definitions: ConnectorDefinition[]): string[] {
  const seen = new Map<string, string>();
  const dupes: string[] = [];
  for (const d of definitions) {
    if (seen.has(d.key)) dupes.push(d.key);
    seen.set(d.key, d.key);
  }
  return dupes;
}
