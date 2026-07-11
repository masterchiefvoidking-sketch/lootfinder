/** LootFinder V1 design tokens — single source for spacing, radii, and semantic colors. */

export const DESIGN_TOKENS = {
  version: "ux-v1",
  radius: {
    sm: "0.375rem",
    md: "0.5rem",
    lg: "0.75rem",
    full: "9999px",
  },
  spacing: {
    pageX: "1rem",
    pageY: "1.5rem",
    section: "1.5rem",
    card: "1rem",
  },
  shadow: {
    sm: "0 1px 2px rgb(0 0 0 / 0.25)",
    md: "0 4px 12px rgb(0 0 0 / 0.2)",
  },
  motion: {
    fast: "150ms",
    normal: "200ms",
    slow: "300ms",
  },
} as const;

export const STATUS_COLORS = {
  success: "var(--status-success)",
  warning: "var(--status-warning)",
  error: "var(--status-error)",
  info: "var(--status-info)",
  neutral: "var(--status-neutral)",
} as const;
