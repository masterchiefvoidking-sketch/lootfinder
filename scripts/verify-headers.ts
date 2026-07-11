#!/usr/bin/env node
import { readFileSync } from "fs";
import { join } from "path";
import { SECURITY_HEADERS } from "../src/lib/security/headers";

const ROOT = process.cwd();
const failures: string[] = [];

const nextConfig = readFileSync(join(ROOT, "next.config.ts"), "utf8");
const middleware = readFileSync(join(ROOT, "src/middleware.ts"), "utf8");

const requiredInNext = ["SECURITY_HEADERS", "headers()"];
for (const marker of requiredInNext) {
  if (!nextConfig.includes(marker)) failures.push(`next.config.ts: missing ${marker}`);
}

if (!middleware.includes("applySecurityHeaders")) {
  failures.push("middleware.ts: missing applySecurityHeaders");
}

for (const header of Object.keys(SECURITY_HEADERS)) {
  if (!nextConfig.includes(header) && !middleware.includes(header)) {
    const inHeadersModule = readFileSync(join(ROOT, "src/lib/security/headers.ts"), "utf8").includes(header);
    if (!inHeadersModule) failures.push(`missing header definition: ${header}`);
  }
}

const report = {
  headersDefined: Object.keys(SECURITY_HEADERS),
  failures,
  passed: failures.length === 0,
};

console.log(JSON.stringify(report, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
