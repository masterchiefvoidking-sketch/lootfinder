# Campaign 7 — Operational Validation & Production Readiness

## Mission

LootFinder is feature complete. From Campaign 7 forward, the objective changes:

**The goal is no longer to build. The goal is to prove.**

Every recommendation, workflow, search result, notification, and automation must earn its place through real-world usage.

## Hard Scope Boundary

**Allowed:**
- Bug fixes discovered during operational use
- Usability improvements backed by friction logs
- Performance tuning with measured regressions
- Evidence-backed refinements
- Operational documentation and metrics collection
- Release readiness verification

**Not allowed:**
- New features
- Architecture changes
- Speculative improvements
- New business logic, domains, ranking, or AI reasoning

## Operational Trial

Run LootFinder for **30–90 days** as though it were a full-time employee.

Use it daily for real work:

- Find grants, rebates, supplier promotions
- Track bids and equipment deals
- Manage construction projects
- Capture receipts and field data
- Follow funding workflows
- Use AI planning (LootLord)
- Execute mobile workflows (`/field`)

**No demo mode. Real work only.**

## Success Criteria

Campaign 7 completes when the **V1 Release Audit** (`V1_RELEASE_AUDIT.md`) contains evidence-based answers for:

1. Financial impact (dollars saved, earned, grants, rebates, contracts)
2. Opportunity quality (precision, recall, false positives, misses)
3. AI quality (helpful vs incorrect vs hallucinated)
4. Workflow completion rates (discovery → award → outcome)
5. UX friction (frequency-weighted log)
6. Reliability (crashes, sync, connectors, data integrity)
7. All release criteria in `RELEASE_READINESS_CHECKLIST.md`

## Weekly Cadence

Every week, complete `WEEKLY_REVIEW_TEMPLATE.md` and file issues only for evidence-backed fixes.

## Version Planning (post-approval)

If go/no-go is **GO**:

- Tag: `v1.0.0`
- Branch: `release/v1.0`
- Freeze feature development
- Roadmap: V1.1 (QoL), V1.2 (domains/integrations), V2.0 (major changes only with evidence)
