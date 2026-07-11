import type { ActivityEventRecord, RenderedActivityEvent } from "./types";
import { getEventTypeDefinition } from "./catalog";

export function renderActivityEvent(
  event: ActivityEventRecord,
  metadata?: Record<string, unknown>,
): RenderedActivityEvent {
  const def = getEventTypeDefinition(event.eventType);
  const hints = def?.renderHints ?? [];
  const meta = metadata ?? {};
  const badges: string[] = [event.category, event.severity];
  if (event.status === "PINNED") badges.push("Pinned");
  if (event.isFavorite) badges.push("Favorite");

  const metrics: Array<{ label: string; value: string }> = [];

  if (hints.includes("amount") && meta.amount != null) {
    metrics.push({ label: "Amount", value: `$${meta.amount}` });
  }
  if (hints.includes("status") && meta.status != null) {
    metrics.push({ label: "Status", value: String(meta.status) });
  }
  if (hints.includes("confidence") && meta.confidence != null) {
    metrics.push({ label: "Confidence", value: `${meta.confidence}%` });
  }
  if (hints.includes("health") && meta.health != null) {
    metrics.push({ label: "Health", value: String(meta.health) });
  }
  if (hints.includes("imported") && meta.imported != null) {
    metrics.push({ label: "Imported", value: String(meta.imported) });
  }
  if (hints.includes("errors") && meta.errors != null) {
    metrics.push({ label: "Errors", value: String(meta.errors) });
  }
  if (hints.includes("duration") && meta.durationMs != null) {
    metrics.push({ label: "Duration", value: `${meta.durationMs}ms` });
  }
  if (hints.includes("claims") && meta.claims != null) {
    metrics.push({ label: "Claims", value: String(meta.claims) });
  }
  if (hints.includes("conflicts") && meta.conflicts != null) {
    metrics.push({ label: "Conflicts", value: String(meta.conflicts) });
  }
  if (hints.includes("freshness") && meta.freshness != null) {
    metrics.push({ label: "Freshness", value: String(meta.freshness) });
  }

  const actions: Array<{ label: string; href: string }> = [];
  if (event.deepLink) {
    actions.push({ label: "Open", href: event.deepLink });
  }
  if (event.sourceType && event.sourceId) {
    actions.push({
      label: "View source",
      href: event.deepLink ?? `/${event.sourceType}/${event.sourceId}`,
    });
  }

  return {
    id: event.id,
    title: event.title,
    subtitle: event.subtitle,
    summary: event.summary || event.descriptionMd.slice(0, 200),
    category: event.category,
    eventType: event.eventType,
    severity: event.severity,
    badges,
    metrics,
    actions,
    deepLink: event.deepLink,
    createdAt: event.createdAt,
  };
}
