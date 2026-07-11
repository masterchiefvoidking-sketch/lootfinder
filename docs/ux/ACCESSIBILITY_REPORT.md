# Accessibility Report — Campaign 1

**Target:** WCAG 2.1 AA

## Implemented

| Requirement | Status |
|-------------|--------|
| `lang="en"` on `<html>` | ✓ |
| Skip to main content link | ✓ |
| `#main-content` landmark | ✓ |
| Focus visible styles (`:focus-visible`) | ✓ |
| `prefers-reduced-motion` support | ✓ |
| Screen reader announcements (command palette) | ✓ |
| Form labels on sign-in | ✓ |
| `aria-label` on icon-only buttons | ✓ |
| `aria-current="page"` on active nav | ✓ |
| `role="alert"` on error messages | ✓ |
| `role="status"` on empty states | ✓ |
| Checkbox `aria-label` on bulk select | ✓ |
| Semantic `<time datetime>` on timeline | ✓ |
| Filter toolbar `aria-label` | ✓ |

## Contrast

Dark theme uses `--foreground` on `--background` with sufficient contrast for body text. Status colors use dedicated tokens with badge backgrounds at 20% opacity.

## Keyboard Navigation

- Full sidebar navigable via Tab
- Command palette keyboard-first
- Mobile nav sheet focus-trapped when open
- Escape closes palette and mobile menu

## Verification

```bash
npm run verify:accessibility
```

## Remaining Debt

- Full axe-core automated scan deferred to Campaign 2 CI integration
- Some legacy pages still use raw `<h1>` without PageHeader (non-blocking)
