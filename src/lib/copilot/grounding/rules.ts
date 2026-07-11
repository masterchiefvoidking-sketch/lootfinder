import { SAFETY_DISCLAIMERS } from "@/lib/analyst/safety";
import type { CopilotGrounding, CopilotEvidence } from "../types";
import { COPILOT_VERSION } from "../types";

export function createGrounding(
  evidence: CopilotEvidence[],
  modulesConsulted: string[],
  missingInformation: string[] = [],
  confidenceLimitations: string[] = [],
): CopilotGrounding {
  return {
    evidence,
    modulesConsulted: [...new Set(modulesConsulted)],
    missingInformation,
    confidenceLimitations,
    dataTimestamp: new Date().toISOString(),
    version: COPILOT_VERSION,
  };
}

export function standardDisclaimers(): string[] {
  return [
    ...SAFETY_DISCLAIMERS.slice(0, 2),
    "LootLord orchestrates canonical systems — it does not invent data or bypass permissions.",
  ];
}

export function assertGrounded(evidence: CopilotEvidence[], modules: string[]): void {
  if (evidence.length === 0 && modules.length === 0) {
    throw new Error("Response must cite at least one evidence source or consulted module");
  }
}

export function missingDataMessage(field: string): string {
  return `No ${field} available in repository — not inferred.`;
}
