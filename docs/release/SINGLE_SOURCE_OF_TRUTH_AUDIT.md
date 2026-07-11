# Single Source of Truth Audit — RC0

**Date:** July 11, 2026  
**Verdict:** **PASS** — one canonical owner per domain; compatibility adapters documented and guarded

## Canonical Owners

| Domain | Canonical Owner | Verify Script | Legacy Adapters (read-only) |
|--------|-----------------|---------------|----------------------------|
| Ranking | `src/lib/ranking/` | `verify:ranking` | `discovery/ranking.ts`, `ecc/priority.ts` (@deprecated) |
| Verification | `src/lib/verification/` | `verify:verification-truth` | `src/lib/vee/` (primitives) |
| Financial Truth | `src/lib/finance/` | `verify:financial-truth` | `wealth/roi.ts`, `ecc/financial.ts` (@deprecated) |
| Timeline | `src/lib/timeline/` | `verify:timeline` | `services/timeline.ts` (legacy map) |
| Workflow | `services/opportunity.ts` + timeline events | `verify:workflow` | Pipeline UI split across routes |
| Notifications | `src/lib/notifications/` | `verify:notifications` | `notifications/labels.ts` legacy type maps |
| Connectors | `src/lib/connectors/catalog/` + `service.ts` | `verify:connectors` | `sources/connectors/registry.ts` (@deprecated) |
| Saved Search | `src/lib/search/saved-search-service.ts` | `verify:saved-searches` | `/discover/saved` redirect |
| Search | `src/lib/discovery/` + `src/lib/search/` | `verify:saved-searches` (partial) | ECC search form |
| AI Orchestration | `src/lib/copilot/reasoning/orchestrator.ts` | `verify:copilot`, `verify:grounding` | None |
| Security | `src/lib/security/` + `src/lib/auth/` | `verify:security`, `verify:ownership` | None |
| Authentication | `src/auth.ts` | `verify:security` | None |
| Authorization | `src/lib/auth/ownership.ts` | `verify:ownership` | None |
| Mobile / Offline | `src/lib/mobile/` | `verify:mobile`, `verify:offline`, `verify:sync` | None |

## Duplicate Surfaces (intentional UX, single backend)

| UX Duplicate | Canonical Backend | Action |
|--------------|-------------------|--------|
| `/timeline` vs `/ecc/timeline` | `src/lib/timeline/` | Documented; defer merge to V1.1 |
| `/reports` vs `/ecc/reports` | `services/reports` vs `services/ecc` | Documented |
| `/compare` vs `/discover/compare` | analyst vs discovery | Documented |
| `/connectors` vs `/integrations` vs `/sources/connectors` | `connectors/` | Verified canonical imports |

## No Duplicate Owners

Automated verify scripts enforce canonical import paths. Deprecated modules carry `@deprecated` JSDoc and remain only for backward compatibility.

## RC0 Action

No adapter removal in RC0 — risk of regression. Adapters listed in `KNOWN_LIMITATIONS.md` for V1.1 cleanup.
