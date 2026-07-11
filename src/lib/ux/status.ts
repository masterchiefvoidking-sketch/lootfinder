/** Standardized status language across LootFinder. */

export type StandardStatus =
  | "success"
  | "error"
  | "warning"
  | "pending"
  | "verified"
  | "expired"
  | "blocked"
  | "loading"
  | "disabled"
  | "archived"
  | "info";

export const STATUS_LABELS: Record<StandardStatus, string> = {
  success: "Success",
  error: "Error",
  warning: "Warning",
  pending: "Pending",
  verified: "Verified",
  expired: "Expired",
  blocked: "Blocked",
  loading: "Loading",
  disabled: "Disabled",
  archived: "Archived",
  info: "Info",
};

export const STATUS_BADGE_VARIANT: Record<
  StandardStatus,
  "success" | "warning" | "danger" | "secondary" | "outline" | "default"
> = {
  success: "success",
  error: "danger",
  warning: "warning",
  pending: "secondary",
  verified: "success",
  expired: "warning",
  blocked: "danger",
  loading: "secondary",
  disabled: "outline",
  archived: "outline",
  info: "default",
};

export function formatStatusLabel(status: string): string {
  const key = status.toLowerCase() as StandardStatus;
  return STATUS_LABELS[key] ?? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
