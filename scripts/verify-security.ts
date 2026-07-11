#!/usr/bin/env node
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { SECURITY_LIMITS } from "../src/lib/security/constants";

const ROOT = process.cwd();

function read(rel: string) {
  return readFileSync(join(ROOT, rel), "utf8");
}

const failures: string[] = [];

const requiredFiles = [
  "src/lib/security/constants.ts",
  "src/lib/security/safe-url.ts",
  "src/lib/security/ssrf.ts",
  "src/lib/security/rate-limit.ts",
  "src/lib/security/headers.ts",
  "docs/security/SECURITY_BASELINE.md",
  "docs/security/THREAT_MODEL.md",
];

for (const f of requiredFiles) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing file: ${f}`);
}

const actions = read("src/app/actions.ts");
const signInActions = read("src/app/sign-in/actions.ts");

if (!signInActions.includes("sanitizeCallbackUrl")) {
  failures.push("sign-in: missing callback URL sanitization");
}

if (!actions.includes("requireRole(\"ADMIN\")")) {
  failures.push("actions: source review must require ADMIN role");
}

if (!read("src/auth.ts").includes("checkRateLimit")) {
  failures.push("auth: missing sign-in rate limiting");
}

if (!read("src/lib/services/intelligence.ts").includes("resetLearning(userId: string)")) {
  failures.push("intelligence: resetLearning must accept userId");
}

if (!read("prisma/schema.prisma").includes("userId       String\n  user         User")) {
  failures.push("schema: IntelligenceGoal missing userId ownership");
}

const secretPatterns = ["AUTH_SECRET=", "passwordHash", "SEED_USER_PASSWORD"];
for (const rel of ["src/app/layout.tsx", "src/app/page.tsx"]) {
  const content = read(rel);
  for (const p of secretPatterns) {
    if (content.includes(p)) failures.push(`${rel}: possible secret exposure (${p})`);
  }
}

const report = {
  secVersion: SECURITY_LIMITS.version,
  failures,
  checksRun: requiredFiles.length + 6,
  passed: failures.length === 0,
};

console.log(JSON.stringify(report, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
