# Component Inventory — ux-v1

## Shared UX (`src/components/ux/`)

| Component | File | Purpose |
|-----------|------|---------|
| EmptyState | `empty-state.tsx` | Zero-data screens |
| ErrorState | `error-state.tsx` | Recoverable errors |
| PageHeader | `page-header.tsx` | Titles + breadcrumbs |
| Breadcrumbs | `page-header.tsx` | Navigation trail |
| StatusChip | `status-chip.tsx` | Standard status badges |
| Skeleton | `loading-skeleton.tsx` | Loading placeholders |
| ListSkeleton | `loading-skeleton.tsx` | List loading |
| PageSkeleton | `loading-skeleton.tsx` | Full page loading |
| SkipLink | `skip-link.tsx` | a11y skip nav |
| FilterBar | `filter-bar.tsx` | Filter container |
| FilterChip | `filter-bar.tsx` | Filter pills |
| CommandPalette | `command-palette.tsx` | ⌘K navigation |
| CommandPaletteTrigger | `command-palette.tsx` | Palette button |
| KeyboardShortcutsProvider | `keyboard-provider.tsx` | Global shortcuts |
| MobileNavSheet | `mobile-nav-sheet.tsx` | Mobile navigation |
| AppUxProviders | `app-providers.tsx` | Root UX wrapper |

## UI Primitives (`src/components/ui/`)

Button, Input, Label, Card, Badge, Select, Textarea, Dialog (via radix)

## Layout

| Component | File |
|-----------|------|
| CommandCenterShell | `layout/command-center-shell.tsx` |

## Utilities (`src/lib/ux/`)

tokens, status, keyboard, a11y, pages
