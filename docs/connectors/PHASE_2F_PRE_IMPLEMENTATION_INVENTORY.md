# Phase 2F Pre-Implementation Inventory

| Definition/Function | Location | Purpose | Owner | Capabilities | Collection Method | Duplicate Of | Final Decision |
| ------------------- | -------- | ------- | ----- | ------------ | ----------------- | ------------ | -------------- |
| `CONNECTOR_REGISTRY` | `src/lib/connectors/registry.ts` | Hub integration catalog | Global | OAuth/import features | USER_AUTHORIZED_IMPORT | Canonical catalog | Retain as legacy hub view; canonical in `catalog/` |
| `SOURCE_CONNECTORS` | `src/lib/sources/connectors/registry.ts` | Source collection catalog | Global | Import parsers | Mixed legacy enums | Canonical catalog | Migrate to `catalog/definitions.ts` |
| `Connector` model | prisma | User installation | userId | Runtime state | — | — | Retain; add `connectorKey`, `credentialState` |
| `ConnectorSync` | prisma | Sync execution | userId via connector | — | — | ConnectorExecution | Retain; canonical also writes `ConnectorExecution` |
| `connectIntegration()` | services/connectors.ts | Install connector | userId | — | — | createConnectorInstallation | Route to canonical service |
| `runConnectorSync()` | services/connectors.ts | Execute sync | userId | — | — | executeConnector | Add compliance gate + canonical execution |
| `isCollectionMethodAllowed()` | sources/connectors/registry | Compliance check | — | — | SCRAPING block | assertConnectorExecutionAllowed | Canonical compliance |
| `buildHealthMetrics()` | connectors/health.ts | Health scoring | — | — | — | getConnectorHealth | Canonical health wraps + MOCK truth |

## Duplicate Writable Paths Removed

- New installations via `createConnectorInstallation()` in `src/lib/connectors/service.ts`
- `connectIntegration()` delegates to canonical when definition exists

## Mock Isolation

Hub OAuth connectors (`google.calendar.events`, etc.) marked `MOCK` with `STATIC_MOCK` health strategy.
