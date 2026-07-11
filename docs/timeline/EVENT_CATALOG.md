# Event Catalog

**Registry:** `src/lib/timeline/catalog.ts`  
**Count:** 55+ registered event types

## Categories

| Category | Examples |
|----------|----------|
| DISCOVERY | `discovery.opportunity.created`, `discovery.opportunity.imported` |
| SEARCH | `search.executed`, `search.saved.created` |
| FUNDING | `funding.award.received`, `funding.application.submitted` |
| PROJECTS | `project.created`, `project.task.completed` |
| DOCUMENTS | `document.added`, `vault.application.submitted` |
| MARKETPLACE | `marketplace.listing.saved`, `marketplace.price.alert` |
| AUTOMATION | `automation.rule.triggered`, `automation.check.completed` |
| VERIFICATION | `verification.completed`, `verification.conflict.detected` |
| SECURITY | `security.access.denied`, `security.export.performed` |
| CONNECTOR | `connector.sync.completed`, `connector.sync.failed` |
| FINANCIAL | `financial.income.recorded`, `financial.roi.updated` |
| USER / PROFILE | `user.preference.changed`, `user.profile.updated` |
| SYSTEM | `system.migration.completed`, `system.seed.completed` |
| AI | `ai.analysis.completed`, `ai.recommendation.generated` |
| RADAR | `radar.change.detected`, `radar.watchlist.scanned` |
| NOTIFICATION | `notification.published`, `notification.read` |

## Rich Rendering Hints

| Event Type | Rendered Metrics |
|------------|------------------|
| `funding.award.received` | Amount, Status, Deadline, Source |
| `connector.sync.*` | Health, Imported, Errors, Duration |
| `verification.completed` | Confidence, Claims, Conflicts, Freshness |
| `ai.analysis.completed` | Confidence |

## Legacy Mappings

Uppercase legacy opportunity types map to catalog types:

| Legacy | Catalog |
|--------|---------|
| `CREATED` | `legacy.opportunity.created` |
| `SCORE_UPDATED` | `legacy.opportunity.score_updated` |
| `STATUS_CHANGED` | `legacy.opportunity.status_changed` |
| `DOCUMENT_ADDED` | `legacy.opportunity.document_added` |
| `APPLICATION_SUBMITTED` | `legacy.opportunity.application_submitted` |
| `WON` | `legacy.opportunity.won` |
| ... | See `LEGACY_TIMELINE_TYPE_MAP` |

## Validation

Unknown `eventType` values are rejected at publish time via `assertEventTypeRegistered()`.

Run `npm run verify:timeline` to validate catalog integrity.
