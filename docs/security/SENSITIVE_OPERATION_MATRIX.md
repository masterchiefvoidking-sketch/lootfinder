# Sensitive Operation Matrix — Phase 1.5

Operations that require authentication, ownership verification, and audit events (where noted).

## Deletions

| Operation | Service | Ownership | Audit |
|-----------|---------|-----------|-------|
| Profile delete | `profile.deleteProfile` | `userId` on profile | `profile.delete` |
| Automation rule delete | `automation.deleteAutomationRule` | `userId` on rule | `automation.rule.delete` |
| Saved search delete | `deleteSavedSearch` | `assertCanonicalSavedSearchOwned` | `saved_search.delete` |
| Legacy saved search delete | `deleteLegacySavedOpportunitySearch` | `assertSavedSearchOwned` | `discovery.saved_search.delete` |
| Search history delete | `discovery.deleteSearchHistory` | `requireProfileScope` | `discovery.search_history.delete` |
| Import draft reject | `import-queue` | `userId` | via action layer |
| Opportunity/archive batch | `batch` | per-opportunity `userId` | partial |

## Exports

| Operation | Service | Ownership | Audit |
|-----------|---------|-----------|-------|
| Wealth export | `wealth.generateWealthExport` | `requireProfileScope` + `userId` | `wealth.export` |
| Funding export | `funding.generateFundingExport` | `assertProjectOwned` | `funding.project.export` |
| Learning export | `intelligence.exportLearningData` | user-scoped interactions | `learning.export` |
| Vault bundle export | `vault.createExportBundleForApplication` | `assertVaultApplicationOwned` | export category |
| Search history export | `discovery.exportSearchHistory` | `requireProfileScope` | export category |

## Credential operations

| Operation | Service | Ownership | Audit |
|-----------|---------|-----------|-------|
| Connect integration | `connectors.connectIntegration` | `userId` + optional profile | `connector.connect` |
| Revoke integration | `connectors.revokeIntegration` | `assertConnectorOwned` | `connector.revoke` |
| Credential fingerprint | `connectors.security` | production blocks raw secrets | N/A |

## Approval-gated

| Operation | Service | Ownership | Audit |
|-----------|---------|-----------|-------|
| Import draft approve | `import-queue.approveImportDraft` | `userId` on draft | `import_draft.approve` |
| Vault user approval | `vault.setUserApproval` | application ownership | action layer |
| Automation approval resolve | `automation.resolveApprovalRequest` | opportunity-scoped | partial |

## Financial mutations

| Operation | Service | Ownership | Audit |
|-----------|---------|-----------|-------|
| Confirm income | `wealth.confirmIncome` | `assertIncomeRecordOwned` | `income.confirm` |
| Record income/savings | `wealth.recordIncome/recordSavings` | profile scope + optional opp | N/A |
| Financial summary read | `finance.getFinancialSummaryFor*` | `userId` + profile/project ownership | N/A |
| State transition ESTIMATED→CONFIRMED | wealth / funding services | ownership + `canTransition()` | `financial` category |
| Verification read / verify | `verification.getVerificationSummary` | `assertOpportunityOwned` | N/A |
| Evidence mutation | `services/vee.verifyOpportunity` | `assertOpportunityOwned` | `VERIFICATION_PERFORMED` event |

Phase 2D: all verification queries require `userId` and opportunity ownership.

## Known gaps (Phase 1.5)

- `IntelligenceGoal` lacks `userId` column — goals not tenant-isolated at DB level
- `deleteGoal` — no per-user ownership yet
- ECC weekly report aggregates — partially scoped; see `PRISMA_QUERY_OWNERSHIP_AUDIT.md`
