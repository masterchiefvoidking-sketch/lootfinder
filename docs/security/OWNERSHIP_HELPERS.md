# Ownership Helpers — Phase 1.5

Canonical module: `src/lib/auth/ownership.ts`

## Helpers

| Helper | Chain verified |
|--------|----------------|
| `assertUserOwned(userId, recordUserId)` | Direct user ID match |
| `assertProfileOwned(userId, profileId)` | `User → UserProfile` |
| `assertOpportunityOwned(userId, opportunityId)` | `User → Opportunity` |
| `assertProjectOwned(userId, projectId)` | `User → Project` |
| `assertProjectTaskOwned(userId, taskId)` | `User → Project → ProjectTask` |
| `assertConnectorOwned(userId, connectorId)` | `User → Connector` |
| `assertImportDraftOwned(userId, draftId)` | `User → ImportDraft` |
| `assertNotificationOwned(userId, notificationId)` | `User → Notification` |
| `assertAutomationOwned` / `assertAutomationRuleOwned` | `User → AutomationRule` |
| `assertVaultApplicationOwned(userId, applicationId)` | `User → Profile → VaultApplication` |
| `assertDocumentOwned` / `assertVaultDocumentOwned` | `User → Profile → VaultDocument` |
| `assertDocumentVersionOwned(userId, versionId)` | `User → Profile → VaultDocument → DocumentVersion` |
| `assertWatchlistOwned(userId, watchlistId)` | `User → Profile → RadarWatchlist` |
| `assertIncomeRecordOwned` / `assertSavingsRecordOwned` | `User → Profile → financial record` |
| `assertSavedSearchOwned(userId, searchId)` | `User → Profile → OpportunitySavedSearch` |

## Profile scoping

`src/lib/auth/profile-scope.ts`:

- `resolveOwnedProfileId(userId, profileId?)` — never returns null; throws `AuthorizationError` with `PROFILE_NOT_OWNED`
- `requireProfileScope(profileId?)` — returns `{ userId, profileId }` for service queries
- `whereProfileOwned(profileId)` — Prisma where fragment

## Error behavior

All helpers throw `AuthorizationError` with message **"Resource unavailable"** and a safe `reasonCode`. Denials emit `SecurityAuditEvent` with outcome `DENIED` when audit write succeeds.

Never reveals whether another user's record exists.

## Usage pattern

```ts
const { userId, profileId } = await requireProfileScope(input.profileId);
await assertOpportunityOwned(userId, opportunityId);
const rows = await prisma.savedLoot.findMany({
  where: { userId, ...filters },
});
```
