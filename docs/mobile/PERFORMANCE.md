# Mobile Performance

## Targets

- Fast startup: shell cached via service worker
- Smooth scrolling: `overflow-x-hidden`, `page-container` tokens
- Minimal battery: `shouldDeferSync` on low battery + slow-2g
- Low memory: media stored by reference; sync sends metadata not blobs
- Responsive search: offline cache search is in-memory filter

## Avoided

- Constant GPS polling (opt-in only via `rankByProximity`)
- Aggressive background sync (manual + reconnect trigger)
- Large animation on field pages

## Touch targets

Quick actions and forms use `min-h-[44px]` per Campaign 1 a11y standards.
