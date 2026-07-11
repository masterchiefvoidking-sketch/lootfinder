#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { CONNECTOR_REGISTRY_VERSION, validateAllDefinitions, listConnectorDefinitions } from "../src/lib/connectors/catalog";
import { listParsers, validateParserRegistration } from "../src/lib/connectors/parsers/registry";

const ROOT = process.cwd();

const ALLOWED_INSTALLATION_WRITES = new Set([
  "src/lib/connectors/service.ts",
  "src/lib/services/connectors.ts",
  "prisma/seed.ts",
]);

const DEPRECATED_REGISTRY = /SOURCE_CONNECTORS\s*=\s*\[/;
const UNSAFE_CREDENTIAL = /\b(ENCRYPTED|SECURELY_STORED|READY)\b.*credential/i;

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (e === "node_modules" || e === ".next" || e === "generated") continue;
      files.push(...walk(p));
    } else if (e.endsWith(".ts") && !e.endsWith(".test.ts")) files.push(p);
  }
  return files;
}

const duplicateWritable: string[] = [];
const legacyRegistryHits: string[] = [];
const unsafeLabels: string[] = [];

for (const file of walk(join(ROOT, "src"))) {
  const rel = file.replace(ROOT + "/", "");
  const content = readFileSync(file, "utf8");

  if (/prisma\.connector\.create\b/.test(content) && !ALLOWED_INSTALLATION_WRITES.has(rel)) {
    duplicateWritable.push(`${rel}: direct prisma.connector.create`);
  }

  if (DEPRECATED_REGISTRY.test(content) && !rel.includes("sources/connectors/registry.ts")) {
    legacyRegistryHits.push(`${rel}: private SOURCE_CONNECTORS catalog`);
  }

  if (UNSAFE_CREDENTIAL.test(content) && !rel.includes("connectors.test")) {
    unsafeLabels.push(`${rel}: unsafe credential label`);
  }
}

const definitionErrors = validateAllDefinitions();
const parserErrors = validateParserRegistration();
const definitions = listConnectorDefinitions();
const keys = new Set<string>();
const duplicateKeys: string[] = [];
for (const d of definitions) {
  if (keys.has(d.key)) duplicateKeys.push(d.key);
  keys.add(d.key);
  if (!d.version) duplicateKeys.push(`${d.key}: missing version`);
  if (!d.compliance?.status) duplicateKeys.push(`${d.key}: missing compliance`);
  if (d.status === "MOCK" && d.compliance.status === "APPROVED") {
    duplicateKeys.push(`${d.key}: MOCK with APPROVED compliance`);
  }
}

const report = {
  connectorRegistryVersion: CONNECTOR_REGISTRY_VERSION,
  definitionCount: definitions.length,
  definitionValidationErrors: definitionErrors,
  parserValidationErrors: parserErrors,
  duplicateKeys,
  duplicateWritablePaths: duplicateWritable,
  legacyPrivateRegistries: legacyRegistryHits,
  unsafeCredentialLabels: unsafeLabels,
};

console.log(JSON.stringify(report, null, 2));

if (
  definitionErrors.length > 0 ||
  parserErrors.length > 0 ||
  duplicateKeys.length > 0 ||
  duplicateWritable.length > 0 ||
  legacyRegistryHits.length > 0 ||
  unsafeLabels.length > 0
) {
  process.exit(1);
}
