# V1 Feature Manifest — Authoritative Inventory

**Version:** 1.0.0-rc1 (candidate)  
**Date:** July 11, 2026

## Core Platform

| Name | Purpose | Owner | Route | Docs | Tests | Status |
|------|---------|-------|-------|------|-------|--------|
| Command Center | Executive dashboard, priorities | `services/ecc.ts` | `/` | `docs/ux/` | `ecc/ecc.test.ts`, E2E | **Ship** |
| Authentication | Sign-in, session | `src/auth.ts` | `/sign-in` | `docs/security/AUTH_ARCHITECTURE.md` | `security.test.ts` | **Ship** |
| Discover | Opportunity search & ranking | `lib/discovery/`, `lib/ranking/` | `/discover` | `docs/ranking/` | `discovery.test.ts`, E2E | **Ship** |
| Loot Score | 0–100 opportunity scoring | `lib/scoring/` | (embedded) | README | `scoring` tests | **Ship** |
| Pipeline | Kanban saved-loot stages | `services/opportunity.ts` | `/pipeline` | — | `command-center.test.ts` | **Ship** |
| Watchlist | Reviewed opportunities | `services/command-center.ts` | `/watchlist` | — | unit | **Ship** |
| Activity Timeline | Unified event history | `lib/timeline/` | `/timeline` | `docs/timeline/` | `timeline.test.ts`, E2E | **Ship** |
| Notifications | Canonical alerts | `lib/notifications/` | `/notifications` | `docs/notifications/` | E2E | **Ship** |
| Saved Searches | Persisted search filters | `lib/search/saved-search-service.ts` | `/searches` | `docs/search/` | E2E | **Ship** |
| Verification | Trust & evidence summaries | `lib/verification/` | `/verification` | `docs/verification/` | E2E | **Ship** |
| Financial Truth | ROI, return/hour, reconciliation | `lib/finance/` | `/wealth`, `/reports` | `docs/finance/` | E2E | **Ship** |
| Projects | Project planner & tasks | `lib/planner/` | `/projects` | — | `planner.test.ts` | **Ship** |
| Funding Stack | Grant/funding planner | `lib/funding/` | `/funding` | — | unit | **Ship** |
| Marketplace | Deals & purchases | `lib/marketplace/` | `/marketplace` | — | `marketplace.test.ts` | **Ship** |
| Connectors | Integration registry | `lib/connectors/` | `/connectors`, `/integrations` | `docs/connectors/` | E2E | **Ship** |
| Source Engine | Legal intake (CSV, URL, etc.) | `lib/sources/` | `/sources/*` | README | parser tests | **Ship** |
| Automations | Rules & reminders | `lib/automation/` | `/automations` | — | `automation.test.ts` | **Ship** |
| LootLord Copilot | Grounded AI advisor | `lib/copilot/` | `/copilot` | `docs/copilot/` | `verify:copilot` | **Ship** |
| Business Wealth | Contractor opportunity OS | `lib/business/` | `/business` | `docs/construction/` | E2E | **Ship** |
| Field Operations | Mobile PWA, offline, sync | `lib/mobile/` | `/field` | `docs/mobile/` | E2E | **Ship** |
| Intelligence | Success metrics, goals | `lib/intelligence/` | `/intelligence` | — | `metrics.ts` tests | **Ship** |
| Profile | Multi-profile matching | `services/profile.ts` | `/profile` | — | unit | **Ship** |
| Calendar | Deadlines & reminders | `services/reminders.ts` | `/calendar` | — | unit | **Ship** |
| Network | Contacts & relationships | `lib/network/` | `/network` | — | unit | **Ship** |
| Vault | Document storage | `lib/vault/` | `/vault` | — | unit | **Ship** |
| Radar | Opportunity radar view | `lib/radar/` | `/radar` | — | unit | **Ship** |
| UX System | Pages registry, a11y, tokens | `lib/ux/` | — | `docs/ux/` | E2E | **Ship** |
| Performance | Limits, pagination, cache | `lib/performance/` | — | `docs/performance/` | `verify:performance` | **Ship** |
| Security | Headers, rate limit, SSRF | `lib/security/` | — | `docs/security/` | 12 test files | **Ship** |

## Module Count

- **37** top-level `src/lib` modules
- **92** app routes
- **626** unit tests
- **44** E2E tests
- **24** verify scripts

## Release Status Key

- **Ship** — included in V1 RC0, verified
- **Defer** — not in V1 (none at feature level; limitations in `KNOWN_LIMITATIONS.md`)

This manifest is authoritative for V1 scope. Changes require RC or V1.1 process.
