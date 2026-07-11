# Connector Registry Architecture

**Version:** `connector-registry-v1`

## Components

```
src/lib/connectors/catalog/     — canonical definitions (single catalog)
src/lib/connectors/service.ts   — installation + execution API
src/lib/connectors/parsers/     — parser registry (no fetch)
src/lib/connectors/registry.ts  — legacy hub shape (backward compat)
Connector (DB)                  — user installation
ConnectorExecution (DB)         — execution records
```

## API

- `getConnectorDefinition(key)` — canonical lookup by key or legacy id
- `listConnectorDefinitions()`
- `assertConnectorExecutionAllowed()`
- `createConnectorInstallation()` / `executeConnector()` / `getConnectorHealth()`

## UI

- `/connectors` — canonical management
- `/integrations` — hub (uses canonical service for connect/sync)
- `/sources/connectors` — source catalog view (reads canonical)
