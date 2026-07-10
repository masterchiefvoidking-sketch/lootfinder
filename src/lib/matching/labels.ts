import type { MatchLabel } from "./types";

export function getMatchLabel(score: number): MatchLabel {
  if (score >= 90) return "Perfect Fit";
  if (score >= 75) return "Strong Fit";
  if (score >= 60) return "Possible Fit";
  if (score >= 40) return "Weak Fit";
  return "Not a Fit";
}

export function getMatchLabelColor(label: MatchLabel): string {
  switch (label) {
    case "Perfect Fit":
      return "text-emerald-400";
    case "Strong Fit":
      return "text-green-400";
    case "Possible Fit":
      return "text-yellow-400";
    case "Weak Fit":
      return "text-orange-400";
    case "Not a Fit":
      return "text-red-400";
  }
}

export function getMatchBadgeVariant(
  label: MatchLabel
): "success" | "warning" | "danger" | "secondary" | "outline" {
  switch (label) {
    case "Perfect Fit":
    case "Strong Fit":
      return "success";
    case "Possible Fit":
      return "warning";
    case "Weak Fit":
      return "outline";
    case "Not a Fit":
      return "danger";
  }
}
