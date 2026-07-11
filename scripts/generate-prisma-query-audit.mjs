#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from "fs";
import { join, relative } from "path";

const ROOT = process.cwd();
const TARGET_DIRS = ["src/lib/services", "src/lib/auth"];

const QUERY_RE = /prisma\.\w+\.(findMany|findFirst|findUnique|update|delete|upsert|aggregate|groupBy|\$queryRaw)/g;

function walk(dir) {
  const files = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) files.push(...walk(p));
    else if (e.endsWith(".ts") && !e.endsWith(".test.ts")) files.push(p);
  }
  return files;
}

function classify(block, file) {
  if (block.includes("SECURITY_SCOPE:")) return { scope: "system/catalog", enforcement: "documented" };
  if (/userId|profileId|whereProfileOwned|requireProfileScope/.test(block))
    return { scope: "user/profile-scoped", enforcement: "where clause" };
  if (/profile:\s*\{|project:\s*\{|connector:\s*\{/.test(block))
    return { scope: "parent-owned", enforcement: "relation filter" };
  if (file.includes("seed")) return { scope: "seed-bootstrap", enforcement: "explicit seed" };
  return { scope: "unresolved", enforcement: "needs review" };
}

const rows = [];
for (const dir of TARGET_DIRS) {
  const full = join(ROOT, dir);
  for (const file of walk(full)) {
    const content = readFileSync(file, "utf8");
    const rel = relative(ROOT, file);
    let m;
    QUERY_RE.lastIndex = 0;
    while ((m = QUERY_RE.exec(content))) {
      const block = content.slice(m.index, m.index + 200).replace(/\s+/g, " ");
      const fnMatch = content.slice(0, m.index).match(/export async function (\w+)/g);
      const fn = fnMatch ? fnMatch[fnMatch.length - 1].replace("export async function ", "") : "—";
      const model = m[0].match(/prisma\.(\w+)/)[1];
      const { scope, enforcement } = classify(block, rel);
      rows.push({ file: rel, fn, model, query: m[1], scope, enforcement, status: scope === "unresolved" ? "OPEN" : "OK" });
    }
  }
}

mkdirSync(join(ROOT, "docs/security"), { recursive: true });
let md = "# Prisma Query Ownership Audit\n\n";
md += `Generated ${new Date().toISOString().slice(0, 10)}. Total queries scanned: **${rows.length}**.\n\n`;
md += "| File | Function | Model | Query Type | Ownership Scope | Enforcement | Status |\n";
md += "| ---- | -------- | ----- | ---------- | --------------- | ----------- | ------ |\n";
for (const r of rows.slice(0, 500)) {
  md += `| ${r.file} | ${r.fn} | ${r.model} | ${r.query} | ${r.scope} | ${r.enforcement} | ${r.status} |\n`;
}
if (rows.length > 500) md += `\n*Truncated — ${rows.length - 500} additional rows omitted.*\n`;
const open = rows.filter((r) => r.status === "OPEN").length;
md += `\n## Summary\n\n- OK: ${rows.length - open}\n- OPEN: ${open}\n`;
writeFileSync(join(ROOT, "docs/security/PRISMA_QUERY_OWNERSHIP_AUDIT.md"), md);
console.log(`Wrote ${rows.length} rows, ${open} open`);
