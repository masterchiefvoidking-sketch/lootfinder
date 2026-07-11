import type { FieldCapturePayload } from "./types";

export interface ConflictDetectionResult {
  hasConflict: boolean;
  explanation: string;
  fields: string[];
}

/** Detect sync conflicts between local and server field capture payloads. */
export function detectFieldCaptureConflict(
  local: FieldCapturePayload,
  server: FieldCapturePayload,
): ConflictDetectionResult {
  const fields: string[] = [];

  if (local.title.trim() !== server.title.trim()) fields.push("title");
  if ((local.notes ?? "").trim() !== (server.notes ?? "").trim()) fields.push("notes");
  if ((local.ocrText ?? "").trim() !== (server.ocrText ?? "").trim()) fields.push("ocrText");
  if (local.localVersion !== server.localVersion) fields.push("version");

  if (fields.length === 0) {
    return { hasConflict: false, explanation: "No conflict", fields: [] };
  }

  return {
    hasConflict: true,
    explanation: `Conflict on: ${fields.join(", ")}. Both copies are preserved until you choose a resolution.`,
    fields,
  };
}

export type ConflictResolutionChoice = "KEEP_LOCAL" | "KEEP_SERVER" | "MERGE";

export function resolveFieldCaptureConflict(
  local: FieldCapturePayload,
  server: FieldCapturePayload,
  choice: ConflictResolutionChoice,
): FieldCapturePayload {
  if (choice === "KEEP_LOCAL") {
    return { ...local, localVersion: Math.max(local.localVersion, server.localVersion) + 1 };
  }
  if (choice === "KEEP_SERVER") {
    return { ...server, localVersion: Math.max(local.localVersion, server.localVersion) + 1 };
  }
  return {
    ...server,
    title: local.title || server.title,
    notes: [server.notes, local.notes].filter(Boolean).join("\n---\n"),
    ocrText: [server.ocrText, local.ocrText].filter(Boolean).join("\n"),
    metadata: { ...(server.metadata ?? {}), ...(local.metadata ?? {}) },
    localVersion: Math.max(local.localVersion, server.localVersion) + 1,
  };
}
