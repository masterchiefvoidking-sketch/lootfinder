import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

const SERVICE_DIR = join(process.cwd(), "src/lib/services");

/** Services required to pass scope guard after Phase 1.5 hardening. */
const HARDENED_SERVICES = new Set([
  "vault.ts",
  "wealth.ts",
  "discovery.ts",
  "profile.ts",
  "funding.ts",
  "planner.ts",
]);

const CALL_PATTERN = /prisma\.\w+\.(findMany|findFirst|updateMany|deleteMany|aggregate)\(/g;

function listServiceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) continue;
    if (entry.endsWith(".ts") && !entry.endsWith(".test.ts")) files.push(full);
  }
  return files;
}

function extractCallBlock(content: string, startIndex: number): string {
  return content.slice(startIndex, startIndex + 400);
}

function isScopedBlock(block: string): boolean {
  if (block.includes("SECURITY_SCOPE:")) return true;
  if (/userId|profileId|whereProfileOwned|profileWhere|requireProfileScope|oppScope|eventScope/.test(block)) return true;
  if (/profile:\s*\{|project:\s*\{|connector:\s*\{|opportunity:\s*\{/.test(block)) return true;
  if (/opportunityId|projectId|watchlistId|stack:\s*\{/.test(block)) return true;
  if (/where:\s*\{\s*id[,:]/.test(block)) return true;
  return false;
}

describe("Query scope guard", () => {
  it("flags unscoped tenant-facing Prisma queries in hardened services", () => {
    const violations: string[] = [];

    for (const file of listServiceFiles(SERVICE_DIR)) {
      const base = file.split("/").pop()!;
      if (!HARDENED_SERVICES.has(base)) continue;

      const content = readFileSync(file, "utf8");
      let match: RegExpExecArray | null;
      CALL_PATTERN.lastIndex = 0;
      while ((match = CALL_PATTERN.exec(content))) {
        const block = extractCallBlock(content, match.index);
        if (!block.includes("where:") && !block.includes("where ")) {
          violations.push(`${base}: ${match[1]} without where clause`);
          continue;
        }
        if (!isScopedBlock(block)) {
          violations.push(`${base}: ${match[1]} — ${block.replace(/\s+/g, " ").slice(0, 80)}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
