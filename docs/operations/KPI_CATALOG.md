# KPI Catalog — Campaign 7 Operational Validation

All KPIs must be measured from **real operational use**, not seed data alone. Seed data provides technical baseline only (`BASELINE_SNAPSHOT.md`).

## Financial Impact

| KPI | Definition | Data source | Formula / notes |
|-----|------------|-------------|-----------------|
| Dollars saved | Verified savings from rebates, discounts, supplier deals | `OpportunityOutcome.valueCaptured`, `/reports`, `src/lib/finance/roi.ts` | Sum where outcome ∈ {APPROVED, REDEEMED, PURCHASED, WON} and category indicates savings |
| Dollars earned | Revenue from contracts won | Same + `OutcomeType.WON` | Sum `valueCaptured` for won contracts |
| Grants awarded | Grant funding received | Outcomes + timeline `funding.award.received` | Count + sum by grant category |
| Rebates claimed | Rebates successfully redeemed | Outcomes `REDEEMED` | Count + sum |
| Contracts won | Bids/contracts secured | Outcomes `WON` | Count |
| Discounts captured | Promotional savings | Vendor promotions + outcomes | Cross-ref `VendorPromotion`, field captures |
| ROI generated | Return on time invested | `calculateSuccessMetrics()` in `src/lib/intelligence/metrics.ts` | `estimatedReturnPerHour`, canonical ROI |

## Opportunity Quality

| KPI | Definition | Data source | Formula / notes |
|-----|------------|-------------|-----------------|
| Opportunities discovered | Total surfaced in trial period | `InteractionEvent`, saved searches, ranking views | Count unique opportunities viewed |
| Relevant opportunities | User-confirmed relevant | `RecommendationFeedback` HELPFUL/VERY_HELPFUL | Count |
| False positives | Irrelevant or wrong recommendations | `RecommendationFeedback` IRRELEVANT/NOT_HELPFUL + pilot journal | Count + rate = FP / (FP + relevant) |
| Duplicate opportunities | Same deal surfaced twice | Dedup audit, user flags | Manual + `src/lib/sources/dedup` signals |
| Expired opportunities | Shown after deadline | Ranking + calendar cross-check | Count |
| Missed opportunities | Known deals not surfaced | Pilot journal, external reference | Manual count |
| Precision | Relevant / (relevant + FP) | Derived | Target: improve weekly |
| Recall | Found / (found + missed) | Derived | Requires external ground truth |

## AI Quality (LootLord / Copilot)

| KPI | Definition | Collection method |
|-----|------------|-------------------|
| Helpful | Saved time or correct guidance | Pilot journal + optional `RecommendationFeedback` |
| Neutral | Accurate but not actionable | Pilot journal |
| Incorrect | Wrong facts or advice | Pilot journal — **blocker if frequent** |
| Hallucinated | Invented opportunities or numbers | Pilot journal — **blocker** |
| Missing context | Ignored profile/project state | Pilot journal |
| Saved time | Minutes saved vs manual research | Self-reported per interaction |
| Manual correction required | User had to fix AI output | Count per week |

**Rule:** AI must remain grounded (`verify:grounding`, `verify:copilot`). Any hallucination in financial or legal context is severity **critical**.

## Workflow Completion

Stages (measure drop-off at each):

```
Discovery → Verification → Project → Application → Award → Financial Outcome
```

| Stage transition | Signals |
|------------------|---------|
| Discovery → Verification | View → verification summary read (`InteractionEvent`) |
| Verification → Project | `SavedLoot` → project link |
| Project → Application | Checklist completion, outcome `APPLIED` |
| Application → Award | Outcome `APPROVED` / `WON` |
| Award → Financial Outcome | `valueCaptured` recorded |

**Abandonment:** Log in `FRICTION_RUBRIC.md` when user stops before next stage.

## UX Friction

See `FRICTION_RUBRIC.md`. Log every instance of:

- Too many clicks
- Couldn't find feature
- Confusing wording
- Slow page
- Unexpected behavior

Prioritize fixes by **frequency × impact**.

## Reliability

| Signal | Source |
|--------|--------|
| Crashes | Browser/server logs, pilot journal |
| Build failures | CI / `validate:campaign-7` |
| Sync failures | `FieldCapture.syncStatus`, conflict count |
| Connector failures | `src/lib/connectors/health.ts`, `/sources` |
| Data inconsistencies | Finance reconciliation, verification truth |
| Security issues | `SecurityAuditEvent`, `verify:security` |
| Performance regressions | `verify:performance`, `benchmark:baseline` |
