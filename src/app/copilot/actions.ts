"use server";

import { requireAuthContext } from "@/lib/auth";
import { orchestrateCopilot } from "@/lib/copilot/reasoning/orchestrator";
import { buildCopilotContext } from "@/lib/copilot/context/builder";
import type { CopilotResponse } from "@/lib/copilot/types";

export async function askLootLordAction(
  message: string,
  sessionId: string,
  options?: { opportunityId?: string; projectId?: string },
): Promise<CopilotResponse> {
  const ctx = await requireAuthContext();
  return orchestrateCopilot({
    message,
    sessionId,
    ctx,
    opportunityId: options?.opportunityId,
    projectId: options?.projectId,
  });
}

export async function getLootLordContextAction() {
  const ctx = await requireAuthContext();
  return buildCopilotContext(ctx);
}
