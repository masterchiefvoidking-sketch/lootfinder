# Tool Registry — Campaign 4

Defined in `src/lib/copilot/tools/registry.ts`.

| Tool | Canonical Module | Mutations |
|------|------------------|-----------|
| `ranking` | `getRankedOpportunitiesForUser` | Read-only |
| `verification` | `getVerificationSummary` | Read-only |
| `financial` | `getFinancialSummaryForUser` | Read-only |
| `search` | `executeSavedSearch`, `listSavedSearches` | Read-only |
| `timeline` | `searchTimelineEvents` | Read-only |
| `analyst` | `getOrRunAnalysis`, `compareOpportunityIds` | Read-only |
| `projects` | `getPlannerProjects`, `getProjectPlannerDetail` | Read-only |
| `connectors` | `getIntegrationHubDashboard` | Read-only |
| `vault` | `getVaultDashboard` | Read-only |
| `workflow` | `getFollowUpsForStage` | Read-only |

All tools call `validateToolInvocation()` and enforce ownership where applicable.
