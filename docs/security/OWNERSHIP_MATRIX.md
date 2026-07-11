# Ownership Matrix — Campaign 3

| Resource | Scope Key | Helper | Campaign 3 Status |
|----------|-----------|--------|-------------------|
| Opportunity | userId | assertOpportunityOwned | ✓ |
| Project | userId | assertProjectOwned | ✓ |
| Connector | userId | assertConnectorOwned | ✓ |
| Notification | userId | assertNotificationOwned | ✓ |
| Timeline event | userId | assertActivityEventOwned | ✓ |
| Saved search | userId | canonical service | ✓ |
| Vault document | profile.userId | assertVaultDocumentOwned | ✓ |
| Income record | profile.userId | assertIncomeRecordOwned | ✓ |
| Import draft | userId | assertImportDraftOwned | ✓ |
| Intelligence goal | userId | assertGoalOwned | ✓ **new** |
| Source review | global queue | ADMIN role | ✓ **new** |
| Source (catalog) | global read | N/A — read-only catalog |

## Cross-User Test Coverage

- `src/lib/security/security.test.ts`
- `src/lib/security/intelligence.test.ts`
- `src/lib/security/connectors.test.ts`
- `src/lib/security/timeline.test.ts`
- `src/lib/security/notifications.test.ts`
- `src/lib/security/finance.test.ts`
- `src/lib/security/verification.test.ts`
- `src/lib/security/search.test.ts`
