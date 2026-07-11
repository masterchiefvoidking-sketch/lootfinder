# False Positive Policy

## Definition

A **false positive** is an opportunity or recommendation that:

- Does not apply to the user's business, location, trade, or project context
- Has expired or is no longer actionable
- Duplicates an opportunity already tracked
- Overstates financial benefit beyond verification summary
- Was surfaced by AI without grounding in real data

## What is NOT a false positive

- Opportunity that applies but user chose not to pursue (record as "passed")
- Low score but correctly categorized opportunity
- Opportunity requiring more research (record friction, not FP)

## How to flag

1. **In app:** `RecommendationFeedback` → `NOT_HELPFUL` or `IRRELEVANT` with explanation
2. **In journal:** Missed/FP log with opportunity ID and reason
3. **Weekly review:** Aggregate count and top 3 root causes

## Reconciliation

| Root cause | Owner | Action |
|------------|-------|--------|
| Ranking context wrong | Engineering | Profile/scoring bug fix if evidenced |
| Stale source data | Operations | Connector refresh, source disable |
| AI hallucination | Engineering | **Critical** — grounding fix |
| User profile incomplete | Operator | Update contractor profile |
| Domain mismatch | Product (V1.1) | Defer domain tuning until post-v1 |

## Targets (evidence-based, not arbitrary)

During pilot, track **week-over-week trend**:

- False positive rate should **decrease or stabilize** after profile tuning
- No release if FP rate > 30% on acted-upon opportunities without documented mitigation plan

## Precision calculation

```
precision = relevant_count / (relevant_count + false_positive_count)
```

Where `relevant_count` = HELPFUL + VERY_HELPFUL feedback on opportunities user engaged with.
