# Index Audit — Campaign 2

## Verified Indexes (No Changes Required)

| Model | Index | Query pattern |
|-------|-------|---------------|
| Opportunity | `[userId, createdAt]` | List, search pagination |
| Opportunity | `[userId, category]` | Category filters |
| Opportunity | `[userId, deadline]` | Expiring soon |
| ActivityEvent | `[userId, createdAt]` | Timeline feed |
| ActivityEvent | `[correlationId, createdAt]` | Workflow chains |
| Notification | `[userId, category, createdAt]` | Filtered inbox |
| SavedLoot | `[userId, status]` | Pipeline stats |
| ConnectorExecution | `[connectorInstallationId, startedAt]` | Execution history |

## Decision: No New Indexes Added

Campaign 2 profiling on dev DB showed existing composite indexes cover optimized query paths. Adding indexes without measured full-table scans would violate evidence-only rule.

## Removed

None — no duplicate or unused indexes identified.
