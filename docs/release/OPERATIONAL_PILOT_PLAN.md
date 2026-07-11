# Operational Pilot Plan — Campaign 7

**Minimum period:** 7 days  
**Recommended:** 14–30 days  
**Production `v1.0.0` promotion:** Blocked until pilot evidence reviewed

## Objective

Prove LootFinder in real business use before production release.

## Daily Use Requirements

- Real grants, rebates, supplier promotions, bids, projects
- Field capture (`/field`) when away from desk
- LootLord for planning — log AI quality
- Record outcomes in `OpportunityOutcome` when money moves

## Metrics to Track

| Category | Metrics |
|----------|---------|
| Financial | Dollars saved/earned, grants, rebates, contracts, ROI |
| Opportunity quality | Discovered, relevant, false positives, duplicates, missed |
| AI | Helpful, incorrect, hallucinated, time saved |
| Workflow | Stage completion, abandonment points |
| Reliability | Sync failures, connector failures, crashes, data issues |
| UX | Friction log entries (severity ≥3) |

## Weekly Cadence

Complete `docs/operations/WEEKLY_REVIEW_TEMPLATE.md` each week.

## Promotion Criteria for `v1.0.0`

1. Minimum 7 days daily real use (14–30 recommended)
2. Financial impact documented with evidence
3. False positive rate understood and accepted
4. No recurring AI hallucinations in financial/legal context
5. Core workflows completed end-to-end
6. `validate:rc0` passes on release commit
7. Updated `V1_RELEASE_AUDIT.md` with go/no-go

## References

- `docs/operations/PILOT_PROTOCOL.md`
- `docs/operations/KPI_CATALOG.md`
- `docs/operations/FRICTION_RUBRIC.md`
