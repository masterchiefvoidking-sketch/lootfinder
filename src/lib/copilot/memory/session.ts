import type { CopilotSessionMemory } from "../types";

const sessions = new Map<string, CopilotSessionMemory>();
const MAX_RECENT = 10;
const TTL_MS = 4 * 60 * 60 * 1000;

function prune() {
  const now = Date.now();
  for (const [id, mem] of sessions) {
    if (now - mem.updatedAt > TTL_MS) sessions.delete(id);
  }
}

export function getSessionMemory(sessionId: string, userId: string): CopilotSessionMemory {
  prune();
  const existing = sessions.get(sessionId);
  if (existing && existing.userId === userId) return existing;
  const mem: CopilotSessionMemory = {
    sessionId,
    userId,
    recentCommands: [],
    updatedAt: Date.now(),
  };
  sessions.set(sessionId, mem);
  return mem;
}

export function updateSessionMemory(
  sessionId: string,
  userId: string,
  update: Partial<Pick<CopilotSessionMemory, "currentTopic" | "currentOpportunityId" | "currentProjectId">>,
  command?: string,
): CopilotSessionMemory {
  const mem = getSessionMemory(sessionId, userId);
  Object.assign(mem, update);
  if (command) {
    mem.recentCommands = [command, ...mem.recentCommands.filter((c) => c !== command)].slice(0, MAX_RECENT);
  }
  mem.updatedAt = Date.now();
  sessions.set(sessionId, mem);
  return mem;
}

export function clearSessionMemory(sessionId: string) {
  sessions.delete(sessionId);
}

/** Test-only */
export function _resetAllSessions() {
  sessions.clear();
}
