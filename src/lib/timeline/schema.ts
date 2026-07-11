import { z } from "zod";
import { assertEventTypeRegistered } from "./catalog";

const publishSchema = z.object({
  userId: z.string().min(1),
  profileId: z.string().nullable().optional(),
  category: z.enum([
    "DISCOVERY", "SEARCH", "FUNDING", "PROJECTS", "DOCUMENTS", "MARKETPLACE",
    "AUTOMATION", "VERIFICATION", "SECURITY", "CONNECTOR", "FINANCIAL",
    "USER", "PROFILE", "SYSTEM", "AI", "RADAR", "NOTIFICATION",
  ]),
  eventType: z.string().min(1),
  title: z.string().min(1).max(500),
  subtitle: z.string().max(500).optional(),
  summary: z.string().max(2000).optional(),
  descriptionMd: z.string().max(10000).optional(),
  severity: z.enum(["DEBUG", "INFO", "NOTICE", "WARNING", "CRITICAL"]).optional(),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
  visibility: z.enum(["USER", "PROFILE", "HIDDEN", "INTERNAL", "SYSTEM"]).optional(),
  tags: z.array(z.string()).optional(),
  source: z.object({ type: z.string(), id: z.string() }).optional(),
  relatedObjects: z.array(z.object({ type: z.string(), id: z.string(), label: z.string().optional() })).optional(),
  threadId: z.string().optional(),
  correlationId: z.string().optional(),
  requestId: z.string().optional(),
  sessionId: z.string().optional(),
  deepLink: z.string().optional(),
  undoToken: z.string().optional(),
  aiContext: z.record(z.string(), z.unknown()).optional(),
  attachments: z.array(z.object({ type: z.string(), label: z.string(), url: z.string().optional() })).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  publisher: z.string().min(1),
}).strict();

export function validatePublishInput(raw: unknown) {
  const parsed = publishSchema.parse(raw);
  const def = assertEventTypeRegistered(parsed.eventType);
  if (def.category !== parsed.category) {
    throw new Error(`Event type ${parsed.eventType} belongs to ${def.category}, not ${parsed.category}`);
  }
  return parsed;
}
