# LootFinder — Architecture Freeze & V1 Audit

**Date:** July 10, 2026  
**Status:** Architecture freeze in effect — no new major features until v1 ships.  
**Scope:** 18 v1 modules, 152 Prisma models, 117 enums, 82 app routes, 88 server actions, 450 tests.

---

## Executive Summary

LootFinder has **all 18 v1 modules implemented** at the library and UI level, but the product is **not v1-ready** as a stable, safe, scalable release. The codebase grew feature-by-feature with strong pure-function engines and tests, but suffers from:

- **No authentication** — all server actions are globally accessible
- **Duplicate notification, search, ROI, evidence, and project systems**
- **Full-table scans** in discovery, reports, pipeline, and automation (blocks 100k+ opportunities)
- **Demo/simulated data** in VEE conflicts and connector sync undermining trust claims
- **README drift** — documents old dashboard; `/` is now Executive Command Center
- **Service-layer test gap** — 25 lib test files, ~0 integration tests for 24 services

**Overall v1 readiness: 6.8/10** (feature breadth high, production hardening low).

---

# Deliverable 1 — Full Module Audit

## Scoring Legend

| Score | Meaning |
|-------|---------|
| 9–10 | Ship-ready with minor polish |
| 7–8 | Functional; targeted cleanup needed |
| 5–6 | Partial; significant gaps before v1 |
| 1–4 | Stub or broken |

---

### 1. Opportunity Dashboard — **7/10**

| Field | Detail |
|-------|--------|
| **Purpose** | CRM views: filtered lists, pipeline, calendar, alerts, opportunity workspace |
| **Status** | Implemented but **fragmented** across `/watchlist`, `/saved`, `/pipeline`, `/calendar`, `/alerts` — no unified `/dashboard` |
| **Public APIs** | `src/lib/services/command-center.ts`, `src/lib/services/opportunity.ts`; routes above; batch actions in `actions.ts` |
| **Models** | `Opportunity`, `OpportunityScore`, `SavedLoot`, `Alert`, `TimelineEvent`, `Reminder`, `ChecklistItem`, `OpportunityNote`, `OpportunityAttachment` |
| **Dependencies** | Scoring, matching, intelligence, automation, analyst, VEE |
| **Duplicates** | `Alert` vs `Notification`; `getCommandCenterStats` vs `getDashboardStats` vs ECC KPIs |
| **Tests** | `command-center.test.ts` (filters, checklist); `reports.test.ts` (1 smoke test) |
| **Security** | Unauthenticated pipeline/batch mutations |
| **Performance** | `getPipelineBoard()` loads all opportunities; stats load full table |
| **UX** | No single landing; README says `/` is dashboard but `/` is ECC |
| **Cleanup** | Paginate pipeline; unify alerts; add `/dashboard` or update docs |

---

### 2. Source Engine — **8/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Legal intake: manual, URL, CSV, newsletter, JSON, saved searches, review queue |
| **Status** | Implemented |
| **Public APIs** | `src/lib/sources/*`, `src/lib/services/import-queue.ts`; `/sources/*` |
| **Models** | `Source`, `ImportBatch`, `ImportDraft`, `SavedSearch`, `SearchRun` |
| **Dependencies** | Scoring (on approve), source intelligence, automation checks |
| **Duplicates** | Two connector registries; opportunity dedup vs source dedup |
| **Tests** | csv-parser, newsletter-parser, dedup, validation, import-queue (transitions only) |
| **Security** | No import size limits; unauthenticated approve/reject |
| **Performance** | `getDedupCandidates()` loads all drafts + opportunities |
| **UX** | Clear review queue and legal disclaimers |
| **Cleanup** | Unify registries; paginate dedup; service integration tests |

---

### 3. Scoring Engine — **9/10**

| Field | Detail |
|-------|--------|
| **Purpose** | 0–100 Loot Score with 12 dimensions, risk penalties, explainable bands |
| **Status** | Implemented — best-tested module |
| **Public APIs** | `src/lib/scoring/index.ts`; integrated via `processOpportunity`, `batchRescore` |
| **Models** | `OpportunityScore`, `ScoreHistory` |
| **Dependencies** | Risk engine, profile (location/eligibility inside score) |
| **Duplicates** | `OpportunityScore.matchScore` (0–10) vs matching engine (0–100) |
| **Tests** | `scoring/index.test.ts` — 12+ scenarios |
| **Security** | N/A (pure functions) |
| **Performance** | Excellent |
| **UX** | `ScoreBreakdown` on detail page |
| **Cleanup** | DRY location/eligibility with matching engine |

---

### 4. User Profile Matching — **8/10**

| Field | Detail |
|-------|--------|
| **Purpose** | 10-dimension profile fit scoring (Perfect Fit → Not a Fit) |
| **Status** | Implemented |
| **Public APIs** | `src/lib/matching/*`, `src/lib/services/profile.ts`; `/profile` |
| **Models** | `UserProfile` |
| **Dependencies** | Used by command-center, discovery, analyst, ECC, radar |
| **Duplicates** | Scoring embeds profile logic; intelligence is third personalization layer |
| **Tests** | `matching/engine.test.ts` |
| **Security** | No user scoping on profiles |
| **Performance** | N×match computed per list view |
| **UX** | Profile switcher, templates, match breakdown |
| **Cleanup** | Document three personalization layers; cache matches |

---

### 5. Command Center (ECC) — **7/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Executive mission control: briefing, risks, decisions, financial snapshot, widgets |
| **Status** | Implemented — homepage at `/` |
| **Public APIs** | `src/lib/ecc/*`, `src/lib/services/ecc.ts`; `/`, `/ecc/*` |
| **Models** | `ExecutiveDashboard`, `ExecutiveWidget`, `DashboardLayout`, `ExecutiveBrief`, `ExecutiveNotification`, `PriorityScore`, `DecisionQueue`, `SystemHealth` |
| **Dependencies** | Nearly every module |
| **Duplicates** | Financial snapshot vs wealth; KPIs vs opportunity dashboard; decisions vs automation approvals |
| **Tests** | `ecc/ecc.test.ts` — strong lib coverage |
| **Security** | Unauthenticated notification/decision resolution |
| **Performance** | 20+ parallel queries per load; `seedEccData()` on every dashboard read |
| **UX** | Rich widgets; mobile nav hides many modules |
| **Cleanup** | Remove seed-on-read; cache aggregates; validate widget layout JSON |

---

### 6. AI Opportunity Analyst — **8/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Evidence-based analysis with executive summary, recommendations, comparison |
| **Status** | Implemented — **rule-based, not LLM** |
| **Public APIs** | `src/lib/analyst/*`, `src/lib/services/analyst.ts`; `/compare`, embedded in detail |
| **Models** | `OpportunityAnalysis` |
| **Dependencies** | Scoring, matching, risk flags |
| **Duplicates** | Intelligence explanation card; `/discover/compare` vs `/compare` |
| **Tests** | `analyst/analyst.test.ts` — ~20 tests including safety |
| **Security** | Auto-runs on first detail view (no rate limit) |
| **Performance** | Acceptable |
| **UX** | "AI" branding may mislead; disclaimers enforced |
| **Cleanup** | Rename to "Analyst Engine"; dedupe with intelligence explanations |

---

### 7. Automation Engine — **7.5/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Rules, reminders, notifications, scheduled checks, approval gates |
| **Status** | Implemented |
| **Public APIs** | `src/lib/automation/*`, `src/lib/services/automation.ts`; `/automations/*` |
| **Models** | `AutomationSettings`, `AutomationRule`, `AutomationRun`, `Notification`, `ScheduledCheck`, `ApprovalRequest`, `ScoreHistory` |
| **Dependencies** | Scoring, pipeline, sources, ECC |
| **Duplicates** | `Alert` vs `Notification`; radar overlap; ECC decisions vs approvals |
| **Tests** | `automation/automation.test.ts` — ~25 tests |
| **Security** | `runAutomationCycleAction` callable by anyone |
| **Performance** | `runAllAutomationRules` O(n) over all opportunities |
| **UX** | Clear safety messaging |
| **Cleanup** | Merge alerts; add cron runner; service tests |

---

### 8. Source Intelligence — **8/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Source metrics, health, rankings, recommendations, compliance, review |
| **Status** | Implemented |
| **Public APIs** | `src/lib/source-intelligence/*`, `src/lib/services/source-intelligence.ts`; `/sources/intelligence/*` |
| **Models** | `SourceMetrics`, `SourceHistory`, `SourceHealth`, `SourceRelationship`, `SourceRecommendation`, `SourceVerification`, `SourceReview` |
| **Dependencies** | Sources, opportunities, profile, intelligence |
| **Duplicates** | `SourceVerification` vs VEE `SourceConfidence`; reports overlap |
| **Tests** | `source-intelligence/source-intelligence.test.ts` — ~25 tests |
| **Security** | Review actions unauthenticated |
| **Performance** | `SourceHealth` snapshots append without pruning |
| **UX** | Rich rankings and health dashboard |
| **Cleanup** | Implement `productivityRank`; prune snapshots; unify source trust with VEE |

---

### 9. Wealth / ROI Dashboard — **7.5/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Track income, savings, ROI, goals, achievements, exports |
| **Status** | Implemented |
| **Public APIs** | `src/lib/wealth/*`, `src/lib/services/wealth.ts`; `/wealth` |
| **Models** | `IncomeRecord`, `SavingsRecord`, `AssetRecord`, `ROIHistory`, `WealthGoal`, `Achievement`, `PortfolioSnapshot`, `FinancialEvent`, `Evidence` |
| **Dependencies** | Opportunity outcomes, ECC, source attribution |
| **Duplicates** | ROI in 4+ places; `FinancialEvent` write-only shadow; dead `Evidence` model |
| **Tests** | `wealth/wealth.test.ts` — ~20 tests |
| **Security** | Financial mutations unauthenticated |
| **Performance** | Acceptable for single-user |
| **UX** | Disclaimers present; export works |
| **Cleanup** | Single canonical ROI module; wire or remove `Evidence` and `FinancialEvent` |

---

### 10. Funding Stack Planner — **7/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Compatible funding stacks, gap analysis, scenarios, roadmap |
| **Status** | Implemented; partial UI (no add-source flow) |
| **Public APIs** | `src/lib/funding/*`, `src/lib/services/funding.ts`; `/funding`, `/funding/[id]` |
| **Models** | `FundingSource`, `FundingStack`, `FundingStackItem`, `CompatibilityCheck`, `FundingScenario`, `FundingRoadmap`, `BudgetSnapshot` |
| **Dependencies** | Shared `Project`, profile, opportunities |
| **Duplicates** | Dual project wizards; OIN compatibility edges; planner timeline |
| **Tests** | `funding/funding.test.ts` |
| **Security** | Export unauthenticated |
| **Performance** | Budget version inflation on every rebuild |
| **UX** | No UI to add funding sources manually |
| **Cleanup** | Unify project creation; add source CRUD actions |

---

### 11. Document Vault — **6/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Document storage, application workspaces, reusable answers, export bundles |
| **Status** | Partial — metadata/workflows only; **no real file upload/encryption** |
| **Public APIs** | `src/lib/vault/*`, `src/lib/services/vault.ts`; `/vault`, `/vault/[id]` |
| **Models** | `VaultDocument`, `DocumentVersion`, `VaultApplication`, `ApplicationField`, `ReusableAnswer`, `ExportBundle`, `EvidenceLog` |
| **Dependencies** | Opportunities, projects, profile |
| **Duplicates** | `ProjectDocument`, `RequiredDocument`, VEE `EvidenceAttachment` |
| **Tests** | `vault/vault.test.ts` — strong lib tests |
| **Security** | `isEncryptedReady` flag without encryption; sensitive exports need confirmation |
| **Performance** | N/A |
| **UX** | Upload stores title only; application fields read-only |
| **Cleanup** | Real file storage; wire missing actions; rename `EvidenceLog` |

---

### 12. Search Engine (Discovery) — **7/10**

| Field | Detail |
|-------|--------|
| **Purpose** | NL query, semantic expansion, ranking, collections, saved searches |
| **Status** | Implemented |
| **Public APIs** | `src/lib/discovery/*`, `src/lib/services/discovery.ts`; `/discover/*` |
| **Models** | `CanonicalSavedSearch`, `SearchExecution`, `SearchHistory`, `SearchQuery`, `OpportunitySavedSearch` (legacy read-only), `DiscoveryFeed`, `OpportunityCollection` |
| **Dependencies** | Matching, intelligence, profile, Phase 2B ranking |
| **Duplicates** | **Phase 2E:** unified to `CanonicalSavedSearch`; source `SavedSearch` remains bookmark domain |
| **Tests** | `discovery/discovery.test.ts`, `search/search.test.ts`, `security/search.test.ts` |
| **Security** | Required `userId`; `assertCanonicalSavedSearchOwned` |
| **Performance** | Bounded ranking candidates; DB-level filter builders |
| **UX** | `/searches` canonical management; `/discover/saved` redirects |
| **Cleanup** | Legacy `OpportunitySavedSearch` / `SavedOpportunityFilter` migrated on list |

---

### 13. Project Planner — **6.5/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Project goals, tasks, milestones, risks, budget, reports |
| **Status** | Implemented service; **read-only UI** |
| **Public APIs** | `src/lib/planner/*`, `src/lib/services/planner.ts`; `/projects`, `/projects/[id]` |
| **Models** | `ProjectTask`, `ProjectMilestone`, `ProjectRisk`, `ProjectBudgetLine`, `ProjectActivity`, `ProjectReport` |
| **Dependencies** | Funding (shared `Project`), marketplace, vault |
| **Duplicates** | Funding planner dual wizards; ECC active projects widget |
| **Tests** | `planner/planner.test.ts` |
| **Security** | Actions exist but unwired |
| **Performance** | List health uses empty budget lines |
| **UX** | Task completion and opportunity linking not wired to UI |
| **Cleanup** | Wire `completeProjectTaskAction`; fix health calculation |

---

### 14. Knowledge Graph (OIN) — **5.5/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Relationship exploration: chains, goals, industries, geography |
| **Status** | Partial — one-time graph build, curated content |
| **Public APIs** | `src/lib/oin/*`, `src/lib/services/oin.ts`; `/network/*` |
| **Models** | `GraphNode`, `GraphEdge`, `RelationshipEvidence`, `OpportunityChain`, `GoalTemplate`, `KnowledgeSnapshot` |
| **Dependencies** | Opportunities, sources, projects |
| **Duplicates** | Funding compatibility; source relationships; analyst alternatives |
| **Tests** | `oin/oin.test.ts` |
| **Security** | N/A |
| **Performance** | O(n²) pairing on initial build; no incremental updates |
| **UX** | No full interactive graph on `/network` |
| **Cleanup** | Incremental graph updates; dedupe compatibility logic |

---

### 15. Executive Command Center — **7.5/10**

*See Module 5 — ECC is the executive layer atop Command Center.*

---

### 16. Connectors Hub — **5/10**

| Field | Detail |
|-------|--------|
| **Purpose** | External integrations, permissions, sync, file import |
| **Status** | Partial — **mock sync only** |
| **Public APIs** | `src/lib/connectors/*`, `src/lib/services/connectors.ts`; `/integrations/*` |
| **Models** | `Connector`, `ConnectorCredential`, `ConnectorSync`, `ImportJob`, `MappingRule`, `SyncConflict` |
| **Dependencies** | Import queue, sources review |
| **Duplicates** | `src/lib/sources/connectors/registry.ts` vs `src/lib/connectors/registry.ts` |
| **Tests** | `connectors/connectors.test.ts` |
| **Security** | SHA-256 labeled "encryption"; no real OAuth |
| **Performance** | N/A |
| **UX** | Two connector pages confuse users |
| **Cleanup** | Merge registries; one real connector; proper credential storage |

---

### 17. Opportunity Radar — **7/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Watchlists, change detection, prioritized alerts, diffs, digests |
| **Status** | Implemented |
| **Public APIs** | `src/lib/radar/*`, `src/lib/services/radar.ts`; `/radar/*` |
| **Models** | `RadarWatchlist`, `RadarEvent`, `OpportunityDiff`, `ChangeSnapshot`, `RadarSettings` |
| **Dependencies** | Matching, opportunities, VEE timeline |
| **Duplicates** | `/alerts` vs `/radar/alerts`; automation scheduled checks |
| **Tests** | `radar/radar.test.ts` — strong |
| **Security** | N/A |
| **Performance** | Snapshot table grows unbounded |
| **UX** | Manual scan only — no cron |
| **Cleanup** | Scheduled scan; unify alerts; snapshot retention |

---

### 18. Verification & Evidence Engine — **6.5/10**

| Field | Detail |
|-------|--------|
| **Purpose** | Trust layer: badges, evidence, conflicts, freshness, confidence |
| **Status** | Implemented — **demo conflicts from fabricated secondary sources** |
| **Public APIs** | `src/lib/vee/*`, `src/lib/services/vee.ts`; `/verification`, embedded in detail |
| **Models** | `OpportunityVerification`, `EvidenceRecord`, `VerificationEvent`, `SourceConfidence`, `ConflictRecord`, `FreshnessSnapshot`, `VerificationFeedback` |
| **Dependencies** | Opportunities, sources, radar diffs |
| **Duplicates** | Wealth `Evidence`; vault `EvidenceLog`; analyst confidence |
| **Tests** | `vee/vee.test.ts` — strong |
| **Security** | Feedback URLs unvalidated |
| **Performance** | Full re-verify rewrites many rows |
| **UX** | Verification hub separate from detail flow |
| **Cleanup** | **Remove demo conflict fabrication**; real multi-source ingestion |

---

### Module Readiness Summary

| # | Module | Score |
|---|--------|-------|
| 1 | Opportunity Dashboard | 7.0 |
| 2 | Source Engine | 8.0 |
| 3 | Scoring Engine | 9.0 |
| 4 | Profile Matching | 8.0 |
| 5 | Command Center / ECC | 7.0 |
| 6 | AI Analyst | 8.0 |
| 7 | Automation | 7.5 |
| 8 | Source Intelligence | 8.0 |
| 9 | Wealth / ROI | 7.5 |
| 10 | Funding Stack | 7.0 |
| 11 | Document Vault | 6.0 |
| 12 | Search Engine | 7.0 |
| 13 | Project Planner | 6.5 |
| 14 | Knowledge Graph | 5.5 |
| 15 | ECC (exec layer) | 7.5 |
| 16 | Connectors Hub | 5.0 |
| 17 | Opportunity Radar | 7.0 |
| 18 | VEE | 6.5 |
| | **Average** | **7.1** |

---

# Deliverable 2 — Refactor Plan

## Phase 0: Freeze (Now)

- No new modules, models, or routes outside v1 list
- All PRs must be bug fix, refactor, test, security, performance, UI cleanup, or docs

## Phase 1: Canonical Architecture (Weeks 1–2)

| Priority | Action | Files Affected |
|----------|--------|----------------|
| P0 | **Unify notifications** — `Alert` → `Notification` with `source` field; redirect `/alerts` → `/radar/alerts` or merged inbox | `opportunity.ts`, `automation.ts`, `alerts/page.tsx` |
| P0 | **Single ranking function** — `rankForUser(opp, profile)` consumed by discovery, command-center, ECC | New `src/lib/ranking/index.ts`; refactor `discovery/ranking.ts`, `intelligence` |
| P0 | **Canonical ROI** — `src/lib/wealth/roi.ts` only; reports/ECC/source-intelligence import it | `reports.ts`, `ecc/financial.ts`, `source-intelligence/metrics.ts` |
| P1 | **Merge connector registries** — rename `Source.connectorId` → `registrySlug`; document Integration Hub vs intake | `sources/connectors/`, `connectors/registry.ts` |
| P1 | **Unify saved searches** — `OpportunitySavedSearch` with `type: SOURCE_URL \| OPPORTUNITY_QUERY` | `import-queue.ts`, `discovery.ts`, schema migration |
| P1 | **VEE owns trust** — deprecate `SourceVerification`; analyst reads VEE confidence | `source-intelligence.ts`, `analyst.ts`, `vee.ts` |
| P2 | **Project UI unification** — `/projects/[id]` hub with Funding tab; deprecate parallel `/funding` list | `projects/[id]/page.tsx`, `funding/page.tsx` |
| P2 | **Vault as file store** — opportunity attachments link to vault docs | `attachments.ts`, `vault.ts` |

## Phase 2: Scale & Safety (Weeks 2–3)

| Priority | Action |
|----------|--------|
| P0 | Add `@@index` on `Opportunity`: `category`, `deadline`, `createdAt`, `estimatedValue`, `sourceId` |
| P0 | Replace `fetchAllOpportunities()` with paginated SQL queries in discovery |
| P0 | Paginate `getPipelineBoard`, `getCommandCenterStats`, `generateReports` |
| P0 | Remove `seedEccData()` / `seedVeeData()` from hot request paths |
| P1 | Add auth middleware (even single-user password) gating server actions |
| P1 | Gate VEE demo conflicts behind `NODE_ENV === 'development'` or seed-only |
| P1 | Validate ECC widget layout with Zod |

## Phase 3: Test & Document (Week 3–4)

| Priority | Action |
|----------|--------|
| P0 | Service integration tests for `processOpportunity`, `verifyOpportunity`, `approveImportDraft` |
| P1 | Security boundary tests for approval gates, vault export, automation safety |
| P1 | Update README for ECC-at-`/`, all 18 modules, seed walkthrough |
| P2 | Add `docs/ARCHITECTURE.md` with canonical module map |

---

# Deliverable 3 — V1 Release Checklist

## Core Flows (Must Work E2E)

- [ ] Import opportunity via CSV → review → approve → scored → appears in discover/pipeline
- [ ] Profile switch changes match scores and discovery ranking
- [ ] Save opportunity → checklist → reminder → calendar shows deadline
- [ ] Pipeline stage change triggers automation follow-up
- [ ] Opportunity detail shows score breakdown + match + analyst + VEE evidence panel
- [ ] Radar scan detects change → alert → diff view
- [ ] Verification badge reflects real sources (no fabricated conflicts)
- [ ] Wealth outcome recording updates ROI dashboard
- [ ] Vault application workflow with user approval before export
- [ ] Automation rule fires → notification → approval queue for dangerous actions
- [ ] ECC dashboard loads in <3s with seed data
- [ ] Discover search returns paginated results in <1s with 1000+ opportunities

## Architecture Gates

- [ ] No major duplicate systems remain (notifications, ROI, saved searches unified)
- [ ] All dangerous actions require explicit approval
- [ ] All scores labeled and explainable
- [ ] All financial values labeled estimated or confirmed
- [ ] All 18 modules have lib tests; critical paths have service tests
- [ ] Dashboard loads without seed-on-read
- [ ] Search uses DB pagination
- [ ] Documentation matches actual routes
- [ ] Demo seed covers full product walkthrough
- [ ] Seed user can test all 18 modules without dead ends

---

# Deliverable 4 — Database Cleanup Plan

## Remove or Deprecate

| Model | Action | Reason |
|-------|--------|--------|
| `Alert` | Migrate → `Notification` | Duplicate notification system |
| `FinancialEvent` | Remove or make canonical ledger | Write-only shadow; wealth ignores it |
| `Evidence` (wealth) | Wire up or remove | Zero creates in codebase |
| `SourceVerification` | Merge → `SourceConfidence` | Duplicate source trust |
| `RelationshipHistory` | Remove or implement | Schema orphan, no writes |

## Rename for Clarity

| Current | Proposed |
|---------|----------|
| `Source.connectorId` | `registrySlug` |
| `EvidenceLog` | `ApplicationAuditLog` |
| `EvidenceRecord` | Keep (VEE canonical) |

## Add Indexes (Required for Scale)

```prisma
model Opportunity {
  // ...
  @@index([category])
  @@index([deadline])
  @@index([createdAt])
  @@index([estimatedValue])
  @@index([sourceId])
  @@index([riskLevel])
}

model Source {
  // ...
  @@index([type])
  @@index([isVerified])
  @@index([trustLevel])
}
```

## Retention Policies

| Table | Policy |
|-------|--------|
| `ChangeSnapshot` | Keep last 10 per opportunity |
| `SourceHealth` | Daily aggregate; prune snapshots >90 days |
| `SearchResult` | Archive after 30 days |
| `FreshnessSnapshot` | Keep latest + monthly archive |
| `AutomationEvent` | Prune after 180 days |

## Schema Stats

- **152 models** — high for v1; resist adding more
- **117 enums** — consolidate where possible (e.g. alert/notification types)
- **SQLite dev** — migrate to Postgres before production scale

---

# Deliverable 5 — Test Coverage Report

## Current State

| Metric | Value |
|--------|-------|
| Test files | 25 |
| Tests passing | 450 |
| Lib modules with tests | ~18/18 v1 modules |
| Service integration tests | 1 (`reports.test.ts` smoke) |
| Server action tests | 0 |
| Security boundary tests | Partial (connectors, automation, vault libs) |

## Coverage by Required Area

| Area | Lib Tests | Service Tests | Status |
|------|-----------|---------------|--------|
| Scoring | ✅ Strong | ❌ | Lib only |
| Matching | ✅ Strong | ❌ | Lib only |
| Source imports | ✅ Parsers | ❌ approve flow | Gap |
| Verification | ✅ Strong | ❌ verifyOpportunity | Gap |
| Automation rules | ✅ Strong | ❌ runCycle | Gap |
| Reminder generation | ✅ Partial | ❌ DB writes | Gap |
| Opportunity workflows | ❌ | ❌ processOpportunity | **Critical gap** |
| Document vault | ✅ Strong | ❌ upload/approval | Gap |
| Project planner | ✅ Strong | ❌ | Gap |
| Funding stack | ✅ Strong | ❌ | Gap |
| ROI calculations | ✅ Strong | ❌ | Gap |
| Search ranking | ✅ Strong | ❌ fetchAll at scale | Gap |
| Dashboard summaries | ✅ ECC lib | ❌ command-center stats | Gap |
| Security boundaries | ⚠️ Partial | ❌ | **Critical gap** |

## Required Test Additions (v1 Gate)

1. `src/lib/services/opportunity.test.ts` — `processOpportunity` end-to-end
2. `src/lib/services/vee.test.ts` — `verifyOpportunity` persistence
3. `src/lib/services/import-queue.test.ts` — approve → score pipeline
4. `src/lib/services/automation.test.ts` — rule execution + approval gates
5. `src/lib/services/vault.test.ts` — export blocked without approval
6. `src/lib/security/boundaries.test.ts` — dangerous action gates

---

# Deliverable 6 — Security Report

## Risk Matrix

| Risk | Severity | Status | Mitigation |
|------|----------|--------|------------|
| No authentication | **Critical** | Open | Add auth middleware before any public deploy |
| Unguarded server actions (88) | **Critical** | Open | Scope actions to session user |
| Global opportunity data (no profileId on SavedLoot) | **High** | Open | Add tenancy or document single-user assumption |
| Connector credential "encryption" is SHA-256 hash | **High** | Mislabeled | Envelope encryption or secrets manager |
| Vault documents not encrypted at rest | **High** | Flag only | Implement encryption for SENSITIVE types |
| VEE fabricated conflicts presented as real | **High** | Demo data | Gate behind seed; label as simulated |
| Mock connector sync | **Medium** | Stub | Label UI "simulated"; no production claims |
| No import size limits | **Medium** | Open | Add max rows/file size |
| ECC widget layout JSON.parse without validation | **Medium** | Open | Zod schema |
| Feedback URLs unvalidated | **Low** | Open | URL validation |
| SQLite unencrypted | **Medium** | Dev only | Postgres + encryption at rest for prod |

## Approval Gates (Working)

| Gate | Location | Status |
|------|----------|--------|
| Automation dangerous actions | `automation/safety.ts`, `approvals.ts` | ✅ Lib tested |
| Vault export sensitive docs | `vault/export.ts` | ✅ Lib tested |
| Vault submit approval | `vault/review.ts` | ✅ Lib tested |
| Connector write permission | `connectors/security.ts` | ✅ Lib tested |
| Analyst no-guarantee language | `analyst/safety.ts` | ✅ Lib tested |
| VEE claim type labeling | `vee/verification.ts` | ✅ Implemented |

## Principle Compliance

> No automatic form submission, purchases, bidding, financing acceptance, or sensitive data sharing without explicit user approval.

**Status: ✅ Compliant at lib layer** — automation blocks unsafe actions; vault requires `userConfirmed`. **Gap:** no auth means anyone can call approval actions.

---

# Deliverable 7 — Performance Report

## Scale Targets vs Current State

| Target | Current | Verdict |
|--------|---------|---------|
| 100,000+ opportunities | Full-table scans in 5+ code paths | ❌ Fails |
| 10,000+ projects | Shared Project model, no pagination on lists | ⚠️ Marginal |
| Large document vaults | No pagination on vault list | ⚠️ Untested |
| Background jobs | Manual triggers only | ❌ No cron |
| Search indexing | In-memory ranking after full load | ❌ Fails |
| Dashboard aggregation | Loads all opps for stats | ❌ Fails |
| Timeline history | Per-domain tables, ECC unions 10+ | ⚠️ Slow at scale |
| Evidence records | Per-opportunity rewrite on verify | ⚠️ OK at moderate scale |

## Critical Hot Paths

| Function | Pattern | Fix |
|----------|---------|-----|
| `discoverySearch` | `findMany` all → filter in memory | SQL WHERE + LIMIT/OFFSET |
| `getCommandCenterStats` | `findMany` all | SQL aggregates |
| `getPipelineBoard` | `findMany` all with includes | Paginate or filter by stage |
| `generateReports` | `findMany` all | Incremental/report snapshots |
| `runAllAutomationRules` | `findMany` all non-terminal | Cursor batch processing |
| `getDedupCandidates` | All drafts + all opps | Indexed lookup by normalized title/URL |
| `buildGraphFromData` | O(n²) pairing | Incremental edge creation |

## Existing Strengths

- Command-center list pagination (skip/take, max 100)
- Heavy indexing on child tables (scores, radar, connectors)
- ECC lib performance tests (1000/5000 items)
- VEE conflict detection performance test (1000 fields <1s)
- 60s discovery search cache (per-process)

## Recommendations

1. Add Opportunity indexes (see DB cleanup plan)
2. Move discovery ranking to SQL ORDER BY with computed columns or materialized `PriorityScore`
3. Add `unstable_cache` or Redis for dashboard aggregates
4. Implement cron for automation cycle + radar scan
5. Snapshot retention policies for ChangeSnapshot, SearchResult
6. Migrate SQLite → Postgres before scale testing

---

# Deliverable 8 — UX Cleanup List

## Global UX Principles

Every screen must answer:
1. **What is this?** — Clear page title + one-line purpose
2. **Why does it matter?** — Contextual subtitle or disclaimer
3. **What should I do next?** — Primary CTA visible
4. **What is risky?** — Risk flags, conflict warnings, scam indicators
5. **What is confirmed vs estimated?** — VEE claim types, wealth status labels

## High-Priority UX Fixes

| Screen | Issue | Fix |
|--------|-------|-----|
| `/` (ECC) | README says "dashboard" | Update nav label consistency; add onboarding tooltip |
| `/alerts` vs `/radar/alerts` | Two "Alerts" pages | Merge or rename |
| `/sources/connectors` vs `/integrations` | Two connector UIs | Single entry point with tabs |
| `/projects` vs `/funding` | Two project lists | Unified project hub |
| `/compare` vs `/discover/compare` | Two compare flows | Single compare with mode param |
| Opportunity detail | Information overload | Collapse sections; VEE panel above fold |
| Mobile nav | Only 6 of 30+ links visible | "More" menu or searchable nav |
| Project detail | Tasks read-only | Wire complete button |
| Vault | Upload doesn't upload files | Disable or implement real upload |
| Integrations | Mock sync looks real | "Simulated" badge on sync results |
| VEE conflicts | Demo data looks real | "Simulated conflict" label |
| Discover feed | Missing titles | Show opportunity title in feed cards |
| Analyst | "AI" implies LLM | Rename to "Opportunity Analyst" |

## Clutter Removal

- Remove or wire unused `StatWidget` component
- Remove duplicate `getDashboardStats` if unused
- Consolidate 3 explanation cards on opportunity detail (analyst + intelligence + VEE notes)
- Hide modules 10–18 from nav until user enables "Advanced" mode (optional)

---

# Deliverable 9 — Final V1 Roadmap

## Milestone 1: Architecture Consolidation (No New Features)

- Unify notifications, ROI, saved searches, connector registries
- Remove demo trust data from VEE
- Add Opportunity indexes
- Remove seed-on-read from ECC/VEE

## Milestone 2: Scale & Safety

- Paginate discovery, pipeline, reports, stats
- Add auth middleware (minimum viable)
- Service integration tests for critical paths
- Cron runner for automation + radar

## Milestone 3: UX Polish

- Merge duplicate pages (alerts, compare, connectors, projects)
- Wire planner task UI
- Label simulated data clearly
- Update README and module docs

## Milestone 4: Vault & Connectors Hardening

- Real file upload for vault (or clearly mark metadata-only)
- One real connector (file import path)
- Proper credential storage

## Milestone 5: Release Candidate

- Full E2E seed walkthrough passes checklist
- 500+ tests with service coverage on critical paths
- Performance test with 10k seeded opportunities
- Security review sign-off

## v1 Definition of Done

LootFinder v1 ships when a seed user can:
1. Import and review an opportunity
2. See explainable score, match, and verification evidence
3. Manage pipeline through to outcome
4. Track wealth ROI from wins
5. Plan a project with funding stack
6. Store documents in vault with approval gates
7. Search and discover opportunities quickly
8. Receive meaningful radar alerts
9. Use automation without dangerous auto-actions
10. Trust that estimated vs confirmed values are clearly labeled

---

# Deliverable 10 — "Do Not Build Yet" Backlog

Features explicitly **postponed** until after v1:

| Item | Reason |
|------|--------|
| Real LLM / GPT integration for analyst | v1 analyst is rule-based and tested |
| OAuth connectors (Gmail, Drive, Slack) | Mock sync only; file import is sufficient for v1 |
| Multi-user / team accounts | Requires auth architecture first |
| Mobile native app | Web responsive is v1 scope |
| Payment processing / billing | Out of scope |
| Auto form submission | Violates safety principles |
| Auto bidding / purchasing | Violates safety principles |
| Public API (REST/GraphQL) | Server actions only for v1 |
| Elasticsearch / vector search | SQL + indexes sufficient for v1 scale target |
| Real-time websocket notifications | Polling/refresh is v1 |
| Marketplace transactions | Browse/compare only |
| Blockchain / crypto integrations | Not in v1 definition |
| Additional modules beyond 18 | Architecture freeze |
| New Prisma models without cleanup first | 152 models is enough |
| Social features / community verification | VEE community badge exists; no social network |
| Email/SMS notification delivery | In-app notifications only for v1 |
| Internationalization (i18n) | English only for v1 |
| White-label / multi-tenant SaaS | Single-user v1 |

---

# Required Architecture Maps

## Database Relationship Map (Simplified)

```mermaid
erDiagram
  Source ||--o{ Opportunity : provides
  Opportunity ||--|| OpportunityScore : scored
  Opportunity ||--o| SavedLoot : pipeline
  Opportunity ||--o{ TimelineEvent : history
  Opportunity ||--o| OpportunityVerification : trust
  Opportunity ||--o{ EvidenceRecord : evidence
  Opportunity ||--o{ RadarEvent : changes
  UserProfile ||--o{ SavedLoot : views
  UserProfile ||--o{ IntelligenceGoal : goals
  Project ||--o{ FundingStack : funding
  Project ||--o{ ProjectTask : tasks
  Project ||--o{ VaultDocument : docs
  Connector ||--o{ ConnectorSync : syncs
  Connector }o--|| Source : feeds
  IncomeRecord }o--o| Opportunity : attributed
  VaultApplication ||--o{ ApplicationField : fields
  VaultApplication ||--o{ ExportBundle : exports
```

**Hub entities:** `Opportunity`, `Source`, `UserProfile`, `Project`  
**Audit sprawl:** 20+ event/history tables (see duplication report)

## Module Dependency Map

```mermaid
flowchart TB
  subgraph ingest [Ingest]
    SE[Source Engine]
    CH[Connectors Hub]
  end

  subgraph core [Core]
    OPP[Opportunity]
    SCORE[Scoring Engine]
    MATCH[Profile Matching]
  end

  subgraph intel [Intelligence]
    ANALYST[AI Analyst]
    INTEL[Adaptive Intelligence]
    VEE[Verification Engine]
  end

  subgraph ops [Operations]
    CC[Command Center]
    ECC[Executive CC]
    AUTO[Automation]
    RADAR[Radar]
  end

  subgraph discover [Discovery]
    SEARCH[Search Engine]
    OIN[Knowledge Graph]
  end

  subgraph plan [Planning]
    FUND[Funding Stack]
    PLAN[Project Planner]
    VAULT[Document Vault]
  end

  subgraph value [Value]
    WEALTH[Wealth Dashboard]
    SI[Source Intelligence]
  end

  SE --> OPP
  CH --> SE
  OPP --> SCORE
  OPP --> MATCH
  SCORE --> INTEL
  MATCH --> INTEL
  OPP --> ANALYST
  OPP --> VEE
  OPP --> CC
  CC --> ECC
  OPP --> AUTO
  OPP --> RADAR
  RADAR --> VEE
  OPP --> SEARCH
  OPP --> OIN
  OPP --> FUND
  FUND --> PLAN
  PLAN --> VAULT
  OPP --> WEALTH
  SE --> SI
```

## User Flow Map

```mermaid
flowchart LR
  A[Discover / Import] --> B[Review Queue]
  B --> C[Score + Match]
  C --> D[Opportunity Detail]
  D --> E{Trust?}
  E -->|VEE Panel| F[Save to Pipeline]
  F --> G[Checklist + Reminders]
  G --> H[Apply via Vault]
  H --> I[User Approval]
  I --> J[Submit Manually]
  J --> K[Record Outcome]
  K --> L[Wealth ROI]
  
  D --> M[Radar Watch]
  M --> N[Change Alert]
  N --> D
```

## API Route Map

| Domain | Routes | Entry Service |
|--------|--------|---------------|
| Home / ECC | `/`, `/ecc/*` | `ecc.ts` |
| Opportunities | `/opportunities/*`, `/pipeline`, `/saved`, `/watchlist`, `/missions`, `/applications`, `/won`, `/archived`, `/calendar`, `/alerts`, `/compare` | `command-center.ts`, `opportunity.ts` |
| Discover | `/discover/*` | `discovery.ts` |
| Sources | `/sources/*` | `import-queue.ts`, `source-intelligence.ts` |
| Integrations | `/integrations/*` | `connectors.ts` |
| Automations | `/automations/*` | `automation.ts` |
| Radar | `/radar/*` | `radar.ts` |
| Verification | `/verification/*` | `vee.ts` |
| Wealth | `/wealth` | `wealth.ts` |
| Vault | `/vault/*` | `vault.ts` |
| Funding | `/funding/*` | `funding.ts` |
| Projects | `/projects/*` | `planner.ts` |
| Network | `/network/*` | `oin.ts` |
| Intelligence | `/intelligence` | `intelligence.ts` |
| Marketplace | `/marketplace/*` | `marketplace.ts` |
| Profile | `/profile` | `profile.ts` |
| Reports | `/reports` | `reports.ts` |

**No REST API** — 88 server actions in `src/app/actions.ts` are the mutation layer.

## Background Job Map

| Job | Trigger | Status |
|-----|---------|--------|
| Automation rule sweep | Manual `runAutomationCycleAction` | ❌ No cron |
| Scheduled source checks | Inside automation cycle | ❌ No cron |
| Radar watchlist scan | Manual `scanRadarAction` | ❌ No cron |
| Deadline reminders | On opportunity create + automation | ⚠️ Inline only |
| Score refresh | Automation rules | ⚠️ Inline only |
| Connector sync | Manual `runConnectorSyncAction` | ⚠️ Mock data |
| Source metrics refresh | On opportunity create + manual | ⚠️ Inline |
| VEE verification | On detail page view (cached 1hr) | ⚠️ Inline |
| ECC system health | On every dashboard load | ⚠️ Inline |
| Import review | Manual human action | ✅ By design |

**v1 requirement:** Add single cron endpoint or CLI invoking automation cycle + radar scan daily.

## Permission Map

| Action | Current Gate | v1 Requirement |
|--------|--------------|----------------|
| View opportunities | None | Auth session |
| Mutate pipeline | None | Auth session |
| Approve import | None | Auth + reviewer role |
| Export vault bundle | `userConfirmed` lib gate | Auth + confirmation modal |
| Automation apply/submit | `ApprovalRequest` | Auth + approval UI |
| Connector connect | Permission registry | Auth + explicit consent |
| Record wealth | None | Auth session |
| Resolve ECC decision | None | Auth session |
| VEE feedback submit | None | Auth session (optional anonymous) |

## Event / Audit Log Map

| Domain | Canonical Table | Consumers |
|--------|-----------------|-----------|
| Opportunity user actions | `TimelineEvent` | Detail page, ECC timeline |
| Verification | `VerificationEvent` | VEE panel, `/verification` |
| Radar changes | `OpportunityDiff` + `RadarEvent` | `/radar/diff`, VEE timeline |
| Automation | `AutomationEvent` | `/automations/logs` |
| Connectors | `ConnectorActivity` | `/integrations/activity` |
| Projects | `ProjectActivity` | Project detail |
| Vault | `EvidenceLog` → rename | Vault detail |
| Sources | `SourceHistory` | Source intelligence |
| Scoring | `ScoreHistory` | Automation logs |
| Intelligence | `InteractionEvent` | Learning (merge → TimelineEvent) |
| Executive | `ExecutiveNotification` | ECC dashboard |

---

# Phase Milestones

## Phase 2A — Canonical Notifications (Complete)

Consolidated fragmented alerting into one `Notification` model and service. See `docs/notifications/PHASE_2A_REPORT.md`.

## Phase 2B — Canonical User Ranking (Complete)

Consolidated opportunity prioritization into `src/lib/ranking/` with `rankForUser()` and `getRankedOpportunitiesForUser()`. Discovery, Command Center, ECC, Radar, Search, and Intelligence enrichment now use the canonical engine. See `docs/ranking/PHASE_2B_REPORT.md`.

**Remaining ranking debt:** Pipeline board may still load unbounded opportunities; ranking snapshots not materialized.

## Phase 2C — Canonical Financial Truth (Complete)

Consolidated ROI, savings, and financial metrics into `src/lib/finance/` with explicit estimated vs confirmed states. See `docs/finance/PHASE_2C_REPORT.md`.

---

# Architecture Freeze Policy

Effective immediately:

| Allowed | Not Allowed |
|---------|-------------|
| Bug fixes | New modules beyond v1 list |
| Refactoring / deduplication | New Prisma models without cleanup |
| Tests (lib + service) | New major UI surfaces |
| Security hardening | Feature expansion |
| Performance (indexes, pagination) | OAuth connectors |
| UI cleanup / clutter removal | LLM integration |
| Documentation | Marketplace transactions |
| API standardization (internal) | Multi-tenant features |

---

*This document is the authoritative v1 audit. Update it as milestones complete.*
