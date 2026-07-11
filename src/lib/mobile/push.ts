import type { PushNotificationTopic } from "./types";

/** Push notification architecture — delivery may be implemented in a future release. */
export const PUSH_TOPICS: PushNotificationTopic[] = [
  { id: "deadlines", label: "Deadlines", enabled: true, description: "Application and bid deadlines" },
  { id: "funding", label: "Funding", enabled: true, description: "Funding status updates" },
  { id: "verification", label: "Verification", enabled: true, description: "Evidence and confidence changes" },
  { id: "sync_failures", label: "Sync failures", enabled: true, description: "Offline queue sync issues" },
  { id: "project_reminders", label: "Project reminders", enabled: true, description: "Task and milestone reminders" },
  { id: "approvals", label: "Approvals", enabled: false, description: "Workflow approval requests" },
  { id: "connectors", label: "Connector failures", enabled: true, description: "Integration health alerts" },
  { id: "opportunity_changes", label: "Opportunity changes", enabled: true, description: "Radar and saved search matches" },
];

export interface PushSubscriptionRequest {
  userId: string;
  topics: string[];
  deviceToken?: string;
  platform: "web" | "ios" | "android";
}

export function buildPushPayload(topic: string, title: string, body: string) {
  return {
    topic,
    title,
    body,
    timestamp: new Date().toISOString(),
    delivery: "architecture-only" as const,
  };
}
