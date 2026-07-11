#!/usr/bin/env node
/**
 * Release readiness gate — runs verify:all and reports status.
 * Full validate:campaign-7 includes typecheck, lint, tests, build (run separately in CI).
 */
import { spawnSync } from "child_process";

function run(cmd: string, args: string[]): { ok: boolean; out: string } {
  const r = spawnSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return { ok: r.status === 0, out: (r.stdout || "") + (r.stderr || "") };
}

const verifyAll = run("npm", ["run", "verify:all"]);
const operations = run("npm", ["run", "verify:operations"]);

const checklist = {
  verifyAll: verifyAll.ok,
  verifyOperations: operations.ok,
  canonicalSystems: verifyAll.ok,
  documentation: operations.ok,
};

const passed = verifyAll.ok && operations.ok;

console.log(
  JSON.stringify(
    {
      passed,
      checklist,
      releaseGate: passed ? "technical-gates-pass" : "blocked",
      note: "Operational pilot evidence required for final go/no-go — see V1_RELEASE_AUDIT.md",
    },
    null,
    2
  )
);

process.exit(passed ? 0 : 1);
