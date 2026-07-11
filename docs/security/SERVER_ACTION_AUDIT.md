# Server Action Audit — Phase 1

Generated from `src/app/actions.ts`. Total actions: **88**.

## Summary

- Authenticated: 88
- Public: 0

## Inventory

| Action | Module | Auth Required | Ownership Rule | Input Validation | Audit Event | Status |
| ------ | ------ | ------------: | -------------- | ---------------: | ----------: | ------ |
| createOpportunityAction | actions.ts | Yes | User-scoped service | Yes | Where sensitive | Secured |
| updateStatusAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| updatePipelineStageAction | actions.ts | Yes | Opportunity | Yes | Where sensitive | Secured |
| saveProfileAction | actions.ts | Yes | Profile | Yes | Where sensitive | Secured |
| createProfileAction | actions.ts | Yes | User-scoped service | Yes | Where sensitive | Secured |
| setActiveProfileAction | actions.ts | Yes | Profile | Partial/implicit | Where sensitive | Secured |
| deleteProfileAction | actions.ts | Yes | Profile | Partial/implicit | Where sensitive | Secured |
| markAlertReadAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| importOpportunitiesAction | actions.ts | Yes | User-scoped service | Yes | Where sensitive | Secured |
| createManualDraftAction | actions.ts | Yes | User-scoped service | Yes | Where sensitive | Secured |
| createUrlCaptureAction | actions.ts | Yes | User-scoped service | Yes | Where sensitive | Secured |
| importCsvAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| importNewsletterAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| updateImportStatusAction | actions.ts | Yes | ImportDraft | Partial/implicit | Where sensitive | Secured |
| createSavedSearchAction | actions.ts | Yes | User-scoped service | Yes | Where sensitive | Secured |
| markSavedSearchCheckedAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| toggleChecklistAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| addChecklistItemAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| deleteChecklistItemAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| createNoteAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| createReminderAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| addLinkAttachmentAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| batchArchiveAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| batchRescoreAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| batchReminderAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| batchStageAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| batchTagsAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| saveFilterAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| rerunAnalysisAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| recordOpenedAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| submitFeedbackAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| recordOutcomeAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| pauseLearningAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| toggleLearningAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| resetLearningAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| resetPreferencesAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| exportLearningAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| importLearningAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| createGoalAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| deleteGoalAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| createAutomationRuleAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| toggleAutomationRuleAction | actions.ts | Yes | AutomationRule | Partial/implicit | Where sensitive | Secured |
| deleteAutomationRuleAction | actions.ts | Yes | AutomationRule | Partial/implicit | Where sensitive | Secured |
| createScheduledCheckAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| runAutomationCycleAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| markNotificationReadAction | actions.ts | Yes | Notification | Partial/implicit | Where sensitive | Secured |
| resolveApprovalAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| updateAutomationSettingsAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| submitSourceDiscoveryAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| approveSourceReviewAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| rejectSourceReviewAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| refreshSourceMetricsAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| exportWealthAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| confirmIncomeAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| recordIncomeAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| recordSavingsAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| refreshWealthSnapshotAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| saveListingAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| createWishlistAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| markPriceAlertReadAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| addListingNoteAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| createProjectAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| toggleDocumentAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| exportFundingAction | actions.ts | Yes | Project | Partial/implicit | Where sensitive | Secured |
| uploadDocumentAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| setUserApprovalAction | actions.ts | Yes | VaultApplication | Partial/implicit | Where sensitive | Secured |
| applyReusableAnswersAction | actions.ts | Yes | VaultApplication | Partial/implicit | Where sensitive | Secured |
| exportBundleAction | actions.ts | Yes | VaultApplication | Partial/implicit | Where sensitive | Secured |
| saveOpportunitySearchAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| deleteSearchHistoryAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| recordSearchInteractionAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| createPlannerProjectAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| linkOpportunityToProjectAction | actions.ts | Yes | Opportunity, Project | Partial/implicit | Where sensitive | Secured |
| completeProjectTaskAction | actions.ts | Yes | Project | Partial/implicit | Where sensitive | Secured |
| generateProjectReportAction | actions.ts | Yes | Project | Partial/implicit | Where sensitive | Secured |
| dismissEccNotificationAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| snoozeEccNotificationAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| resolveEccDecisionAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| saveEccWidgetLayoutAction | actions.ts | Yes | User-scoped service | Yes | Where sensitive | Secured |
| connectIntegrationAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| revokeIntegrationAction | actions.ts | Yes | Connector | Partial/implicit | Where sensitive | Secured |
| runConnectorSyncAction | actions.ts | Yes | Connector | Partial/implicit | Where sensitive | Secured |
| processFileImportAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| scanRadarAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| createWatchlistAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| updateRadarSettingsAction | actions.ts | Yes | User-scoped service | Partial/implicit | Where sensitive | Secured |
| reverifyOpportunityAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |
| submitVerificationFeedbackAction | actions.ts | Yes | Opportunity | Partial/implicit | Where sensitive | Secured |

## Public actions

None. All server actions require authentication via `requireAuthContext()`.
