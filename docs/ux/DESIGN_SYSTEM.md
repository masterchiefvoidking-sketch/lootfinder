# Design System — ux-v1

## Colors (CSS Variables)

| Token | Purpose |
|-------|---------|
| `--primary` | Brand accent, CTAs |
| `--accent` | Success highlights |
| `--destructive` | Errors, critical |
| `--status-success` | Verified, won, complete |
| `--status-warning` | Deadlines, caution |
| `--status-error` | Failures, blocked |
| `--status-info` | Informational |
| `--status-neutral` | Inactive, archived |

## Typography

- **Font:** Geist Sans (body), Geist Mono (code)
- **Page title:** `text-2xl font-bold tracking-tight`
- **Description:** `text-sm text-muted-foreground leading-relaxed`
- **Section:** `text-lg font-semibold`

## Spacing

| Token | Value |
|-------|-------|
| `--page-padding-x` | 1rem |
| `--page-padding-y` | 1.5rem |
| `--section-gap` | 1.5rem |

Utility classes: `.page-container`, `.page-section`

## Components

| Component | Use |
|-----------|-----|
| `PageHeader` | Title, description, breadcrumbs, actions |
| `EmptyState` | Zero-data screens with CTA |
| `ErrorState` | Recoverable errors |
| `FilterBar` / `FilterChip` | Active filter UI |
| `StatusChip` | Standardized status badges |
| `ListSkeleton` | Loading placeholders |

## Radius & Shadows

- Default radius: `--radius: 0.5rem`
- Cards: `rounded-lg border border-border`

## Icons

Single library: **Lucide React** — no mixing icon sets.
