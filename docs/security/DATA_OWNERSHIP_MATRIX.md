# Data Ownership Matrix — Phase 1

Classification of all Prisma models (157). Chain indicates primary ownership path.

## Summary

- **system/global**: 77 models
- **profile-owned**: 38 models
- **project-owned**: 16 models
- **user-owned**: 13 models
- **reference/catalog**: 11 models
- **user+profile**: 2 models

## Models with direct userId

- Account
- Session
- SecurityAuditEvent
- UserProfile
- Opportunity
- SavedLoot
- ImportDraft
- SavedOpportunityFilter
- IntelligenceSettings
- LearnedPreferences
- AutomationSettings
- AutomationRule
- Notification
- Project
- Connector

## Models with profileId

- FinancialEvent
- IncomeRecord
- SavingsRecord
- AssetRecord
- ROIHistory
- WealthGoal
- Achievement
- PortfolioSnapshot
- Wishlist
- PriceAlert
- SavedListing
- ListingNote
- Purchase
- ListingAnalytics
- Project
- VaultDocument
- VaultApplication
- ReusableAnswer
- SearchQuery
- OpportunitySavedSearch
- SearchRecommendation
- DiscoveryFeed
- SearchHistory
- ExecutiveDashboard
- DashboardLayout
- ExecutiveBrief
- ExecutiveNotification
- ExecutiveReport
- DecisionQueue
- Connector
- ConnectorCredential
- ConnectorPermission
- ConnectorActivity
- ImportJob
- RadarWatchlist
- RadarTrend
- RadarDigest
- RadarRule
- AlertHistory
- RadarSettings

## System / catalog (no userId, profileId, or projectId)

- User
- VerificationToken
- Source
- OpportunityScore
- RiskFlag
- ActionStep
- Alert
- SearchRun
- ImportBatch
- SavedSearch
- TimelineEvent
- Reminder
- ChecklistItem
- OpportunityNote
- OpportunityAttachment
- OpportunityTag
- RequiredDocument
- OpportunityAnalysis
- InteractionEvent
- OpportunityOutcome
- RecommendationFeedback
- IntelligenceGoal
- AutomationRun
- AutomationEvent
- ScheduledCheck
- ScoreHistory
- ApprovalRequest
- SourceMetrics
- SourceHistory
- SourceRelationship
- SourceRecommendation
- SourceHealth
- SourceVerification
- SourceReview
- Evidence
- Listing
- ListingPhoto
- ListingHistory
- PriceEstimate
- ComparableItem
- TravelEstimate
- FundingStackItem
- DocumentVersion
- DocumentTag
- ApplicationField
- ApplicationDocument
- ApplicationChecklist
- EvidenceLog
- ExportBundle
- DocumentExpiration
- SearchResult
- SearchAnalytics
- FeedItem
- OpportunityCollection
- CollectionMembership
- GraphNode
- GraphEdge
- RelationshipEvidence
- OpportunityChain
- Dependency
- AlternativeOpportunity
- IndustryMap
- GoalTemplate
- KnowledgeSnapshot
- RelationshipHistory
- ExecutiveWidget
- PriorityScore
- SystemHealth
- ExecutiveMetric
- ConnectorSync
- ConnectorHealth
- ImportRecord
- MappingRule
- SyncConflict
- RadarWatchItem
- RadarEvent
- OpportunityDiff
- ChangeSnapshot
- SourceSnapshot
- OpportunityVerification
- EvidenceRecord
- VerificationEvent
- SourceConfidence
- ConflictRecord
- FreshnessSnapshot
- EvidenceAttachment
- VerificationHistory
- VerificationFeedback

## Critical models remediated in Phase 1

| Model | Chain |
|-------|-------|
| SavedLoot | user-owned |
| Opportunity | user-owned |
| UserProfile | user-owned |
| VaultApplication | profile-owned |
| Project | user+profile |
| Connector | user+profile |
| ConnectorCredential | profile-owned |
| AutomationRule | user-owned |
| Notification | user-owned |
| SavedOpportunityFilter | user-owned |
| ImportDraft | user-owned |
| VaultDocument | profile-owned |
