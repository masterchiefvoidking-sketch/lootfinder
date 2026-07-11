# Known Limitations — LootFinder V1 RC0

**Honest inventory of what is not production-perfect.**

## Not Implemented

- Native iOS/Android apps (PWA only)
- Push notification delivery (FCM/APNs) — architecture only
- Cloud OCR / native barcode SDK — heuristic OCR + manual QR
- Copilot usage telemetry dashboard
- JWT session revocation
- Distributed rate limiting (Redis)
- Binary media upload pipeline on field sync (metadata-first)

## Deferred to V1.1

- Full responsive audit (768px, 1024px, foldables) beyond `/field`
- Offline cache auto-hydration on login
- Consolidate `/compare` and `/discover/compare`
- Consolidate `/timeline` and `/ecc/timeline` UIs
- Remove deprecated adapter layers (`ecc/priority`, `wealth/roi`, `sources/connectors/registry`)
- Pagination for pipeline/reports at 100k+ opportunities
- CSP nonce hardening

## Experimental

- Connector catalog `EXPERIMENTAL` status connectors
- Heuristic OCR (not ML-based)

## Performance Limitations

- Some services load full opportunity tables (pipeline, stats) — acceptable for pilot scale
- In-memory rate limiter (single-process)
- No CDN/asset pipeline beyond Next.js defaults

## Security Limitations

- Accepted debt from Campaign 3 security report
- E2E disables sign-in rate limit in test env only (`E2E_DISABLE_SIGN_IN_RATE_LIMIT`)

## Connector Limitations

- Scraping blocked by default; manual/CSV/URL intake primary
- Simulated connector sync in some demo paths (documented in V1 architecture audit)

## AI Limitations

- Rule-based LootLord orchestrator (not LLM-native)
- Grounding enforced; pilot must validate real-world quality
- Voice input uses browser APIs where available

## Mobile Limitations

- Service worker caches shell only
- Conflict resolution requires user action for some cases
- GPS opt-in only

## Operational

- **Campaign 7 pilot required before `v1.0.0`** — see `OPERATIONAL_PILOT_PLAN.md`
- Minimum 7 days real-world use recommended (14–30 days)
- Financial impact metrics require real evidence

## Technical Debt Accepted for RC0 Merge

Deprecated adapters, duplicate UX routes, workflow E2E gap — none are ship blockers for `main` merge as release candidate; tracked for V1.1.
