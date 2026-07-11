# UX Architecture — Campaign 1

**Version:** `ux-v1`

## Principles

1. **Self-explanatory** — Every screen answers what it is and what to do next
2. **Consistent** — One design system, one navigation model, one status language
3. **Forgiving** — Friendly errors, helpful empty states, clear recovery paths
4. **Accessible** — WCAG AA target: contrast, focus, landmarks, keyboard
5. **Fast-feeling** — Skeletons, optimistic UI, no layout shift

## Layer Structure

```
src/lib/ux/           — Tokens, status language, keyboard, page registry
src/components/ux/    — EmptyState, PageHeader, CommandPalette, skeletons
src/app/globals.css   — Design tokens, focus, reduced motion, page layout
```

## Global Providers

- `AppUxProviders` — Command palette + keyboard shortcuts
- `SkipLink` — Skip to `#main-content`
- `CommandCenterShell` — Sidebar, mobile nav, top bar with palette trigger

## Page Pattern

```tsx
<div className="page-container page-section">
  <PageHeader title="..." description="..." breadcrumbs={[...]} />
  <FilterBar>...</FilterBar>
  {empty ? <EmptyState ... /> : <Content />}
</div>
```

## No Architecture Changes

Campaign 1 modifies presentation only. No new modules, databases, or business logic.
