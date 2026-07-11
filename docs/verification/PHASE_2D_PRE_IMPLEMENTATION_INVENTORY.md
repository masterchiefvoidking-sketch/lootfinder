# Phase 2D Pre-Implementation Inventory

**Version target:** `verification-v1`

| Module | Model/Function | Current Purpose | Inputs | Output | Owner Scope | Duplicate Of | Final Decision |
| ------ | -------------- | --------------- | ------ | ------ | ----------- | ------------ | -------------- |
| VEE | `verifyOpportunity` | Full opportunity verification | Opportunity + source | `OpportunityVerification` | User via opportunity | — | **Canonical write path** |
| VEE | `buildEvidenceFromOpportunity` | Derive evidence from opp fields | Opportunity | Evidence items | User | — | **Canonical projection** |
| VEE | `calculateSourceConfidence` | Source trust score | Source metadata | 0–100 score | Global source | Source Intel health | **Adapter → verification/source-trust** |
| VEE | `opportunityConfidence` | Opp confidence blend | Evidence + source + completeness | 0–100 | User | Analyst confidence | **Replace with calculateVerificationConfidence** |
| VEE | `detectAllConflicts` | Field-level conflicts | Multi-source values | Conflict items | User | — | **Canonical via verification/conflicts** |
| VEE | `buildFreshnessData` | Staleness score | Timestamps + freq | FreshnessData | User | Ranking freshness | **Canonical via verification/freshness** |
| services/vee.ts | `getEvidencePanel` | UI panel data | opportunityId | EvidencePanelData | User | — | **Consume canonical summary** |
| services/analyst.ts | `runOpportunityAnalysis` | AI analysis | Opportunity | `OpportunityAnalysis` | User | VEE confidence | **Use VEE; store analysisCompleteness** |
| analyst/confidence.ts | `calculateConfidence` | Analyst data completeness | AnalystInput | score 0–100 | User | VEE | **Rename to analysisCompleteness** |
| ranking/query.ts | `toRankableInputs` | Ranking candidates | Opportunities | RankableInput | User | VEE | **Use getVerificationTrustBatch** |
| ranking/factors.ts | `verificationConfidence` factor | Ranking weight | confidenceScore | Normalized factor | User | VEE | **Consume VEE output only** |
| ecc.ts | `getRiskCenter` low_confidence | Risk alerts | Low loot score | Risk items | User | VEE | **Use opportunityVerification.confidenceScore** |
| wealth.ts | rankings confidence | Top opp ranking | Analyst confidence | confidenceScore | User | VEE | **Use opportunityVerification** |
| SourceVerification | Prisma model | Source votes | sourceId | vote record | Global | Source trust | **Read-only; not opp verification** |
| SourceConfidence | Prisma model | Cached source scores | Source metrics | Score snapshot | Global | — | **Input to VEE source-trust** |
| seedVeeData | synthetic conflicts | Demo conflicts | Opportunity | ConflictRecord | Seed | — | **Mark isSynthetic=true** |
| radar | change detection | Diff/alert | Opportunity snapshot | Radar event | User | VEE | **Publish observation; VEE reevaluates** |
| marketplace | listing confidence | Deal estimate | Listing fields | confidenceScore | Global catalog | VEE | **Listing estimate only; not opp verification** |

## Competing Confidence Formulas Found

1. `vee/confidence.ts` → `opportunityConfidence` (canonical replacement)
2. `vee/confidence.ts` → `calculateSourceConfidence` (source-trust adapter)
3. `analyst/confidence.ts` → `calculateConfidence` (analysis completeness only)
4. `ranking/factors.ts` → verification factor normalization (consumer only)
5. `marketplace/estimation.ts` → listing confidence (out of scope for opp VEE)

## SourceVerification Decision

`SourceVerification` retained as **read-only source-organization vote log**. Opportunity verification truth owned exclusively by `OpportunityVerification` + `EvidenceRecord` via canonical VEE.
