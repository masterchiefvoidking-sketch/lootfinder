#!/usr/bin/env node
import { execSync } from "child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();

function countFiles(dir: string, ext: string): number {
  let n = 0;
  if (!existsSync(dir)) return 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== "node_modules" && entry.name !== ".next") {
      n += countFiles(p, ext);
    } else if (entry.isFile() && entry.name.endsWith(ext)) {
      n++;
    }
  }
  return n;
}

function countLoc(dir: string): number {
  try {
    const out = execSync(
      `find ${dir} \\( -name "*.ts" -o -name "*.tsx" \\) -not -path "*/node_modules/*" | xargs wc -l 2>/dev/null | tail -1`,
      { encoding: "utf8" }
    );
    const m = out.match(/(\d+)\s+total/);
    return m ? parseInt(m[1], 10) : 0;
  } catch {
    return 0;
  }
}

function countVerifyScripts(): number {
  if (!existsSync(join(ROOT, "scripts"))) return 0;
  return readdirSync(join(ROOT, "scripts")).filter((f) => f.startsWith("verify-") && f.endsWith(".ts")).length;
}

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

const schema = readFileSync(join(ROOT, "prisma/schema.prisma"), "utf8");
const modelCount = (schema.match(/^model /gm) ?? []).length;
const enumCount = (schema.match(/^enum /gm) ?? []).length;
const migrationCount = existsSync(join(ROOT, "prisma/migrations"))
  ? readdirSync(join(ROOT, "prisma/migrations")).filter((d) => statSync(join(ROOT, "prisma/migrations", d)).isDirectory()).length
  : 0;

let testCount = 0;
try {
  const testOut = execSync("npm run test 2>&1", { encoding: "utf8", cwd: ROOT });
  const m = testOut.match(/Tests\s+(\d+) passed/);
  testCount = m ? parseInt(m[1], 10) : 0;
} catch {
  /* tests may fail during generation */
}

const metrics: Record<string, number | string> = {
  locTs: countLoc(join(ROOT, "src")),
  pages: countFiles(join(ROOT, "src/app"), "page.tsx"),
  components: countFiles(join(ROOT, "src/components"), ".tsx"),
  libModules: existsSync(join(ROOT, "src/lib")) ? readdirSync(join(ROOT, "src/lib")).length : 0,
  testFiles: countFiles(join(ROOT, "src"), ".test.ts"),
  e2eSpecs: countFiles(join(ROOT, "e2e"), ".spec.ts"),
  verifyScripts: countVerifyScripts(),
  docsMarkdown: countFiles(join(ROOT, "docs"), ".md"),
  prismaModels: modelCount,
  prismaEnums: enumCount,
  migrations: migrationCount,
  dependencies: Object.keys(pkg.dependencies ?? {}).length,
  devDependencies: Object.keys(pkg.devDependencies ?? {}).length,
  unitTestsPassed: testCount,
  commit: execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim(),
  date: new Date().toISOString().slice(0, 10),
};

// Health score 0-100
let score = 0;
const unitTests = metrics.unitTestsPassed as number;
const verifyScripts = metrics.verifyScripts as number;
const docsMarkdown = metrics.docsMarkdown as number;
const e2eSpecs = metrics.e2eSpecs as number;
const prismaModels = metrics.prismaModels as number;
const migrations = metrics.migrations as number;
const testFiles = metrics.testFiles as number;

if (unitTests >= 600) score += 20;
else if (unitTests >= 400) score += 15;
if (verifyScripts >= 20) score += 15;
if (docsMarkdown >= 100) score += 15;
if (e2eSpecs >= 10) score += 10;
if (prismaModels > 0 && migrations > 0) score += 10;
if (testFiles >= 45) score += 15;
if (existsSync(join(ROOT, ".github/workflows/ci.yml"))) score += 15;

metrics.repositoryHealthScore = Math.min(100, score);

const md = `# Repository Health — RC0

**Generated:** ${metrics.date}  
**Commit:** \`${metrics.commit}\`

## Metrics

| Metric | Value |
|--------|------:|
| TypeScript LOC (src/) | ${Number(metrics.locTs).toLocaleString()} |
| App routes (page.tsx) | ${metrics.pages} |
| Components (.tsx) | ${metrics.components} |
| Lib modules | ${metrics.libModules} |
| Unit test files | ${metrics.testFiles} |
| Unit tests passing | ${metrics.unitTestsPassed} |
| E2E specs | ${metrics.e2eSpecs} |
| Verify scripts | ${metrics.verifyScripts} |
| Documentation files | ${metrics.docsMarkdown} |
| Prisma models | ${metrics.prismaModels} |
| Prisma enums | ${metrics.prismaEnums} |
| Migrations | ${metrics.migrations} |
| Production dependencies | ${metrics.dependencies} |
| Dev dependencies | ${metrics.devDependencies} |

## Repository Health Score

**${metrics.repositoryHealthScore}/100**

Scoring weights: test volume, verify coverage, documentation depth, E2E breadth, schema health, CI presence.

## Notes

- Type coverage: enforced via \`npm run typecheck\` (strict TypeScript)
- Cyclomatic complexity: not instrumented; rely on module tests + verify gates
- Bundle size: run \`npm run build\` — Next.js production output
- Circular dependencies: no automated scan; no known import cycles in canonical modules

## Refresh

\`\`\`bash
npm run health:repository
\`\`\`
`;

import { writeFileSync } from "fs";
writeFileSync(join(ROOT, "docs/release/REPOSITORY_HEALTH.md"), md);
console.log(JSON.stringify(metrics, null, 2));
