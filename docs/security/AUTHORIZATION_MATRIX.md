# Authorization Matrix — Phase 1

## Default policy

> A user cannot read, mutate, export, verify, score, automate, or delete a record unless the record belongs to that user or to a profile they own.

Cross-user access is **denied by default**. Authorization is enforced server-side in services, server actions, and ownership helpers — not in UI visibility alone.

## Enforcement layers

| Layer | Mechanism |
|-------|-----------|
| Middleware | Anonymous users redirected from protected routes |
| Server actions | `requireAuthContext()` + `assert*Owned()` |
| Services | `resolveUserId()` / explicit `userId` parameter + Prisma `where` scoping |
| Ownership helpers | `src/lib/auth/ownership.ts` |
| Audit | `recordSecurityAuditEvent` on denials and sensitive mutations |

## Resource rules

| Resource | Ownership chain | Read rule | Mutate rule | Export / sensitive |
|----------|-----------------|-----------|-------------|-------------------|
| UserProfile | `User → UserProfile` | `userId` match | `assertProfileOwned` | N/A |
| Opportunity | `User → Opportunity` | `userId` match | `assertOpportunityOwned` | Scoring/analysis scoped |
| SavedLoot | `User → SavedLoot` | `userId` match | Via opportunity ownership | Pipeline mutations scoped |
| ImportDraft | `User → ImportDraft` | `userId` match | `assertImportDraftOwned` | Approval gated |
| Project / ProjectTask | `User → Project` | `userId` match | `assertProjectOwned` | Reports/export scoped |
| Connector / Credential | `User → Connector` | `userId` match | `assertConnectorOwned` | Secrets blocked in production |
| AutomationRule | `User → AutomationRule` | `userId` match | `assertAutomationRuleOwned` | Cycle runs scoped |
| Notification | `User → Notification` | `userId` match | `assertNotificationOwned` | N/A |
| VaultApplication / VaultDocument | `User → profile → vault` | Active profile + user | `assertVaultApplicationOwned` | Export bundle gated |
| SavedOpportunityFilter | `User → filter` | `userId` match | **Migrated to CanonicalSavedSearch (Phase 2E)** | N/A |
| CanonicalSavedSearch | `User → search` (+ optional profile) | `userId` match | `assertCanonicalSavedSearchOwned` | Delete audited; export scoped |
| SearchExecution | `User → execution` | `userId` match | `assertSearchExecutionOwned` | N/A |
| IntelligenceSettings / LearnedPreferences | `User` (1:1) | `userId` unique | `userId` unique | Learning export scoped |
| Source / SourceRegistry | System catalog | Authenticated read | Admin review actions scoped to user submissions | Global reference data |
| VerificationRun / Evidence | Opportunity-linked | Via opportunity `userId` | Via opportunity ownership | Synthetic demo tagged |
| IncomeRecord / SavingsRecord / AssetRecord | `User → Profile` | `userId` via profile | `assertIncomeRecordOwned` / `assertSavingsRecordOwned` | Wealth export scoped |
| FundingSource | `User → Project` | `assertProjectOwned` | `assertProjectOwned` | Funding export scoped |
| Financial summary (Phase 2C) | `User` / `Profile` / `Project` | `getFinancialSummaryFor*` requires `userId` | N/A (read-only aggregate) | Provenance scoped to owner |
| Opportunity verification / evidence | `User → Opportunity` | `assertOpportunityOwned` | via `verifyOpportunity` | Evidence panel scoped |

## Explicitly global / system data

These models are **intentionally not user-owned** and require authenticated access only where exposed in UI:

- `Source`, connector registry definitions, category catalogs
- Scoring dimension reference tables
- Marketplace listing catalog (user interactions are profile-scoped)

Legitimate unscoped queries are documented in service code where they aggregate catalog data. User-specific slices always filter by `userId` or owned `profileId`.

## Role model

| Role | Phase 1 capability |
|------|-------------------|
| `USER` | Standard tenant-scoped access |
| `ADMIN` | Same tenant scoping; seed dev account uses ADMIN for local demos |

Team/org administration is **out of scope** for Phase 1.

## IDOR protection

Ownership assertions run **before** mutations and on record ID parameters passed from the client. Tests in `src/lib/security/security.test.ts` verify User A cannot access User B records for opportunities, projects, and connectors.
