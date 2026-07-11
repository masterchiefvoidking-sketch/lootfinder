#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from "fs";
import { join } from "path";
import { DESIGN_TOKENS } from "../src/lib/ux/tokens";
import { APP_PAGES } from "../src/lib/ux/pages";

const ROOT = process.cwd();

const REQUIRED_COMPONENTS = [
  "src/components/ux/empty-state.tsx",
  "src/components/ux/page-header.tsx",
  "src/components/ux/command-palette.tsx",
  "src/components/ux/loading-skeleton.tsx",
  "src/components/ux/error-state.tsx",
  "src/components/ux/filter-bar.tsx",
  "src/components/ux/skip-link.tsx",
];

const KEY_PAGES_EMPTY_STATE = [
  "src/app/searches/page.tsx",
  "src/app/timeline/page.tsx",
  "src/app/notifications/page.tsx",
  "src/app/connectors/page.tsx",
  "src/app/projects/page.tsx",
  "src/app/funding/page.tsx",
];

function walkTsx(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (e === "node_modules" || e === ".next") continue;
      files.push(...walkTsx(p));
    } else if (e.endsWith(".tsx")) files.push(p);
  }
  return files;
}

const missingComponents = REQUIRED_COMPONENTS.filter((p) => !existsSync(join(ROOT, p)));
const missingEmptyOnKeyPages = KEY_PAGES_EMPTY_STATE.filter((p) => {
  const content = readFileSync(join(ROOT, p), "utf8");
  return !content.includes("EmptyState");
});

const globals = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const hasPageTokens = globals.includes(".page-container") && globals.includes("--page-padding-x");

const layout = readFileSync(join(ROOT, "src/app/layout.tsx"), "utf8");
const hasUxProviders = layout.includes("AppUxProviders");

const bareEmptyMessages: string[] = [];
for (const file of walkTsx(join(ROOT, "src/app"))) {
  if (!file.endsWith("page.tsx")) continue;
  const content = readFileSync(file, "utf8");
  const rel = file.replace(ROOT + "/", "");
  if (/No .+ yet\.<\/p>/.test(content) && !content.includes("EmptyState")) {
    bareEmptyMessages.push(rel);
  }
}

const report = {
  uxVersion: DESIGN_TOKENS.version,
  registeredPages: APP_PAGES.length,
  missingComponents,
  keyPagesMissingEmptyState: missingEmptyOnKeyPages,
  bareEmptyMessages: bareEmptyMessages.slice(0, 8),
  bareEmptyMessageCount: bareEmptyMessages.length,
  designTokens: hasPageTokens ? "OK" : "MISSING",
  uxProviders: hasUxProviders ? "OK" : "MISSING",
  commandPalette: existsSync(join(ROOT, "src/components/ux/command-palette.tsx")) ? "OK" : "MISSING",
};

console.log(JSON.stringify(report, null, 2));

if (
  missingComponents.length > 0 ||
  missingEmptyOnKeyPages.length > 0 ||
  !hasPageTokens ||
  !hasUxProviders
) {
  process.exit(1);
}
