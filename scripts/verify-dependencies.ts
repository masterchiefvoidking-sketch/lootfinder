#!/usr/bin/env node
import { execSync } from "child_process";

const failures: string[] = [];

try {
  const raw = execSync("npm audit --json", { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
  const audit = JSON.parse(raw) as {
    metadata?: { vulnerabilities?: { critical?: number; high?: number } };
  };
  const critical = audit.metadata?.vulnerabilities?.critical ?? 0;
  const high = audit.metadata?.vulnerabilities?.high ?? 0;
  if (critical > 0) failures.push(`npm audit: ${critical} critical vulnerabilities`);
  if (high > 5) failures.push(`npm audit: ${high} high vulnerabilities (threshold 5)`);

  console.log(
    JSON.stringify(
      {
        critical,
        high,
        failures,
        passed: failures.length === 0,
      },
      null,
      2,
    ),
  );
} catch (err) {
  const output = err instanceof Error && "stdout" in err ? String((err as { stdout?: Buffer }).stdout) : "";
  try {
    const audit = JSON.parse(output) as {
      metadata?: { vulnerabilities?: { critical?: number; high?: number } };
    };
    const critical = audit.metadata?.vulnerabilities?.critical ?? 0;
    const high = audit.metadata?.vulnerabilities?.high ?? 0;
    if (critical > 0) failures.push(`npm audit: ${critical} critical vulnerabilities`);
    if (high > 5) failures.push(`npm audit: ${high} high vulnerabilities (threshold 5)`);
    console.log(JSON.stringify({ critical, high, failures, passed: failures.length === 0 }, null, 2));
  } catch {
    console.log(JSON.stringify({ error: "npm audit failed", failures: ["npm audit unavailable"], passed: false }, null, 2));
    process.exit(1);
  }
}

process.exit(failures.length > 0 ? 1 : 0);
