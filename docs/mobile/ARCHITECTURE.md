# Mobile Field Architecture

Campaign 6 makes existing LootFinder capabilities usable in the field — without new business logic, ranking, or AI reasoning.

## Layers

```
src/lib/mobile/           — shared types, conflict, OCR, GPS, sync service (server)
src/lib/mobile/client/    — IndexedDB, sync engine, camera, voice (browser)
src/components/mobile/    — field dashboard, capture hub, offline provider
src/app/field/            — field routes and server actions
public/manifest.json      — PWA install surface
public/sw.js              — shell cache only (no API caching)
```

## Principles

- **Capture → Review → Decide → Act → Continue later**
- Offline queue never silently discards work
- OCR text stored separately from originals
- Voice audio preserved alongside optional transcript
- GPS optional and consent-based
- LootLord voice input uses existing orchestrator only

## Field Dashboard (`/field`)

Aggregates canonical data via `getFieldDashboardForUser()`:
- Ranked priorities (existing ranking)
- Calendar deadlines
- Open project tasks
- Recent field captures with sync status
- Quick actions grid (9 one-tap actions)

## PWA

`manifest.json` + service worker caches shell routes only. Auth and API responses are not cached.
