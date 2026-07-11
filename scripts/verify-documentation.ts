#!/usr/bin/env node
import { existsSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

const requiredDocs = [
  "README.md",
  "CHANGELOG.md",
  ".env.example",
  "docs/security/AUTH_ARCHITECTURE.md",
  "docs/release/EXECUTIVE_ENGINEERING_AUDIT.md",
  "docs/release/V1_FEATURE_MANIFEST.md",
  "docs/release/SINGLE_SOURCE_OF_TRUTH_AUDIT.md",
  "docs/release/REPOSITORY_HEALTH.md",
  "docs/release/KNOWN_LIMITATIONS.md",
  "docs/release/RELEASE_MANIFEST.md",
  "docs/release/MERGE_READINESS.md",
  "docs/release/RELEASE_DECISION.md",
  "docs/release/PR_STACK_AUDIT.md",
  "docs/release/RC0_TREE_EQUIVALENCE.md",
  "docs/release/INTEGRATION_CONFLICT_REPORT.md",
  "docs/release/INTEGRATION_MIGRATION_AUDIT.md",
  "docs/release/MAIN_INTEGRATION_REPORT.md",
  "docs/release/POST_MERGE_VALIDATION.md",
  "docs/release/BRANCH_CLEANUP_REPORT.md",
  "docs/release/OPERATIONAL_PILOT_PLAN.md",
  "docs/operations/PILOT_PROTOCOL.md",
  "docs/mobile/ARCHITECTURE.md",
  "docs/copilot/GROUNDING.md",
];

for (const f of requiredDocs) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing doc: ${f}`);
}

console.log(
  JSON.stringify({ failures, passed: failures.length === 0, documentationVersion: "docs-v1" }, null, 2)
);
process.exit(failures.length > 0 ? 1 : 0);
