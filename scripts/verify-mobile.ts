#!/usr/bin/env node
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();
const failures: string[] = [];

const required = [
  "src/lib/mobile/index.ts",
  "src/lib/mobile/types.ts",
  "src/lib/mobile/conflict.ts",
  "src/lib/mobile/ocr.ts",
  "src/lib/mobile/qr.ts",
  "src/lib/mobile/gps.ts",
  "src/lib/mobile/push.ts",
  "src/lib/mobile/security.ts",
  "src/lib/mobile/client/offline-store.ts",
  "src/lib/mobile/client/sync-engine.ts",
  "src/lib/mobile/client/network.ts",
  "src/app/field/page.tsx",
  "src/app/field/capture/page.tsx",
  "src/components/mobile/offline-provider.tsx",
  "src/components/mobile/field-dashboard.tsx",
  "src/components/mobile/quick-actions.tsx",
  "src/components/mobile/field-capture-hub.tsx",
  "public/manifest.json",
  "public/sw.js",
  "docs/mobile/ARCHITECTURE.md",
  "docs/mobile/OFFLINE_MODEL.md",
  "docs/mobile/SYNC_ENGINE.md",
  "docs/mobile/CONFLICT_RESOLUTION.md",
  "docs/mobile/CAMERA_INTEGRATION.md",
  "docs/mobile/OCR.md",
  "docs/mobile/VOICE_NOTES.md",
  "docs/mobile/SECURITY.md",
  "docs/mobile/PERFORMANCE.md",
  "docs/mobile/CAMPAIGN_REPORT.md",
];

for (const f of required) {
  if (!existsSync(join(ROOT, f))) failures.push(`missing: ${f}`);
}

const pages = readFileSync(join(ROOT, "src/lib/ux/pages.ts"), "utf8");
if (!pages.includes("/field")) failures.push("APP_PAGES must include /field");

const copilot = readFileSync(join(ROOT, "src/components/copilot/copilot-panel.tsx"), "utf8");
if (!copilot.includes("Mic")) failures.push("copilot must support voice input");

const layout = readFileSync(join(ROOT, "src/app/layout.tsx"), "utf8");
if (!layout.includes("manifest.json")) failures.push("layout must link manifest");

console.log(JSON.stringify({ failures, passed: failures.length === 0, mobileVersion: "mobile-field-v1" }, null, 2));
process.exit(failures.length > 0 ? 1 : 0);
