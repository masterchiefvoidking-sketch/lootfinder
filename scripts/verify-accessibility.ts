#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();

const REQUIRED = {
  skipLink: "SkipLink",
  mainContent: 'id="main-content"',
  langEn: 'lang="en"',
  focusVisible: ":focus-visible",
  reducedMotion: "prefers-reduced-motion",
  srOnly: ".sr-only",
  statusTokens: "--status-success",
};

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (e === "node_modules" || e === ".next" || e === "generated") continue;
      files.push(...walk(p));
    } else if (/\.(tsx|css)$/.test(e)) files.push(p);
  }
  return files;
}

const layoutPath = join(ROOT, "src/app/layout.tsx");
const globalsPath = join(ROOT, "src/app/globals.css");
const shellPath = join(ROOT, "src/components/layout/command-center-shell.tsx");

const violations: string[] = [];

if (!existsSync(layoutPath)) violations.push("missing layout.tsx");
else {
  const layout = readFileSync(layoutPath, "utf8");
  if (!layout.includes(REQUIRED.skipLink)) violations.push("layout: missing SkipLink");
  if (!layout.includes(REQUIRED.langEn)) violations.push("layout: missing lang=en");
}

if (!existsSync(globalsPath)) violations.push("missing globals.css");
else {
  const css = readFileSync(globalsPath, "utf8");
  if (!css.includes(REQUIRED.focusVisible)) violations.push("globals: missing focus-visible styles");
  if (!css.includes(REQUIRED.reducedMotion)) violations.push("globals: missing reduced-motion");
  if (!css.includes(REQUIRED.srOnly)) violations.push("globals: missing sr-only");
  if (!css.includes(REQUIRED.statusTokens)) violations.push("globals: missing status color tokens");
}

if (!existsSync(shellPath)) violations.push("missing command-center-shell");
else {
  const shell = readFileSync(shellPath, "utf8");
  if (!shell.includes(REQUIRED.mainContent)) violations.push("shell: missing main-content landmark");
  if (!shell.includes('aria-label="Main navigation"')) violations.push("shell: missing nav aria-label");
}

const commandPalette = readFileSync(join(ROOT, "src/components/ux/command-palette.tsx"), "utf8");
if (!commandPalette.includes('aria-label="Command palette"')) {
  violations.push("command-palette: missing aria-label");
}

const pagesWithoutLabels: string[] = [];
for (const file of walk(join(ROOT, "src/app"))) {
  if (!file.endsWith("page.tsx")) continue;
  const content = readFileSync(file, "utf8");
  if (content.includes("<h1") && !content.includes("PageHeader") && !content.includes('aria-label')) {
    const rel = file.replace(ROOT + "/", "");
    if (!rel.includes("sign-in")) pagesWithoutLabels.push(rel);
  }
}

const report = {
  accessibilityVersion: "a11y-v1",
  violations,
  pagesWithoutPageHeader: pagesWithoutLabels.slice(0, 10),
  pagesWithoutPageHeaderCount: pagesWithoutLabels.length,
  checks: {
    skipLink: violations.every((v) => !v.includes("SkipLink")) ? "OK" : "FAIL",
    landmarks: violations.every((v) => !v.includes("main-content")) ? "OK" : "FAIL",
    focusStyles: violations.every((v) => !v.includes("focus-visible")) ? "OK" : "FAIL",
    reducedMotion: violations.every((v) => !v.includes("reduced-motion")) ? "OK" : "FAIL",
  },
};

console.log(JSON.stringify(report, null, 2));

if (violations.length > 0) process.exit(1);
