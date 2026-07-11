#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (e === "node_modules" || e === ".next") continue;
      files.push(...walk(p));
    } else if (e.endsWith(".tsx")) files.push(p);
  }
  return files;
}

const largeMaps: string[] = [];
const missingVirtualization: string[] = [];

for (const file of walk(join(ROOT, "src"))) {
  const rel = file.replace(ROOT + "/", "");
  const content = readFileSync(file, "utf8");

  if (/\.map\(\(/.test(content) && /timeline|notification|execution|log/i.test(rel)) {
    if (!content.includes("VirtualList") && !content.includes("take:") && rel.includes("page.tsx")) {
      const mapCount = (content.match(/\.map\(/g) ?? []).length;
      if (mapCount >= 2) largeMaps.push(`${rel}: ${mapCount} .map() calls`);
    }
  }

  if (rel.includes("timeline/page") && !content.includes("VirtualList") && !content.includes("TimelineFeed")) {
    missingVirtualization.push(rel);
  }
}

const report = {
  version: "profile-render-v1",
  largeListRenders: largeMaps.slice(0, 20),
  timelineVirtualized: missingVirtualization.length === 0 ? "OK" : missingVirtualization,
  recommendations: [
    "Use VirtualList for feeds > 50 items",
    "Prefer server-side take limits before client render",
  ],
};

console.log(JSON.stringify(report, null, 2));

if (missingVirtualization.length > 0) process.exit(1);
