import { FORBIDDEN_CLAIMS, sanitizeAnalysisText } from "@/lib/analyst/safety";
import { isBlockedOutboundUrl } from "@/lib/security/ssrf";
import type { ToolInvocation } from "../types";

const BLOCKED_TOOLS_FOR_USER = new Set(["raw_sql", "admin_override"]);

export function sanitizeCopilotOutput(text: string): string {
  return sanitizeAnalysisText(text);
}

export function validateToolInvocation(inv: ToolInvocation): void {
  if (BLOCKED_TOOLS_FOR_USER.has(inv.tool)) {
    throw new Error(`Tool not permitted: ${inv.tool}`);
  }
  if (inv.input.url && typeof inv.input.url === "string" && isBlockedOutboundUrl(inv.input.url)) {
    throw new Error("URL target not permitted");
  }
}

export function detectHallucinationRisk(output: string): string[] {
  const risks: string[] = [];
  for (const claim of FORBIDDEN_CLAIMS) {
    if (output.toLowerCase().includes(claim)) risks.push(`Forbidden claim detected: ${claim}`);
  }
  return risks;
}

export function assertNoFabricatedNumbers(
  claimed: Record<string, number | undefined>,
  actual: Record<string, number | undefined>,
): string[] {
  const mismatches: string[] = [];
  for (const [key, val] of Object.entries(claimed)) {
    if (val !== undefined && actual[key] !== undefined && val !== actual[key]) {
      mismatches.push(`${key}: claimed ${val} but canonical is ${actual[key]}`);
    }
  }
  return mismatches;
}
