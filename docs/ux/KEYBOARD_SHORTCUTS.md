# Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘K` / `Ctrl+K` | Open command palette |
| `/` | Focus search input (when available) |
| `Esc` | Close command palette / dialogs |
| `⌘⇧H` | Go to Command Center |
| `⌘⇧D` | Go to Discover |
| `⌘⇧N` | Go to Notifications |

## Command Palette

Search pages and quick actions:

- Search opportunities
- Create opportunity
- Create saved search
- Open connectors
- View automations

## Implementation

- `src/lib/ux/keyboard.ts` — shortcut matching
- `src/components/ux/command-palette.tsx` — palette UI
- `src/components/ux/keyboard-provider.tsx` — global listeners

## Guidelines

- Shortcuts disabled when typing in inputs
- All shortcuts documented here
- Palette discoverable via top bar button on desktop
