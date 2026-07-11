# Operational Pilot Protocol — 30–90 Days

## Participants

- **Primary operator:** Business owner or delegate using LootFinder daily for real work
- **Reviewer:** Weekly review owner (can be same person)
- **Engineering:** Bug fixes only, evidence-backed

## Duration

| Phase | Days | Focus |
|-------|------|-------|
| Onboarding | 1–7 | Daily workflows, friction log setup, baseline metrics |
| Steady state | 8–60 | Full operational use, weekly reviews |
| Extension (optional) | 61–90 | Resolve open blockers, confirm metrics stability |

## Daily Checklist (Real Work)

- [ ] Check field dashboard (`/field`) or command center for priorities
- [ ] Run at least one discovery workflow (search, saved search, or ranking)
- [ ] Review verification summary for any saved opportunity acted on
- [ ] Log AI interactions with quality rating (see `DATA_COLLECTION.md`)
- [ ] Complete or advance one project/task workflow
- [ ] Record any friction immediately (don't wait for weekly review)
- [ ] If offline: capture → sync when online; note any sync issues

## Weekly Checklist

- [ ] Complete `WEEKLY_REVIEW_TEMPLATE.md`
- [ ] Update opportunity quality counts (relevant, FP, missed)
- [ ] Update financial outcomes (actual dollars, not estimates)
- [ ] Triage new bugs with `BUG_TRIAGE_TEMPLATE.md`
- [ ] Schedule fixes only if evidence supports priority

## Prohibited During Pilot

- Demo-only usage without real decisions
- Synthetic outcome data entered to inflate metrics
- Feature requests implemented without operational evidence
- Skipping friction logs because "it was minor"

## Exit Criteria

Pilot ends when:

1. Minimum **30 days** of daily use completed
2. At least **4 weekly reviews** filed
3. All **release criteria** in `RELEASE_READINESS_CHECKLIST.md` evaluated
4. `V1_RELEASE_AUDIT.md` completed with go/no-go recommendation
