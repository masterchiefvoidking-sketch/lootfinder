# Friction Rubric

## Issue types

| Type | Example | Default severity |
|------|---------|------------------|
| `clicks` | "Took 8 clicks to attach receipt to project" | 3 |
| `findability` | "Couldn't find rebate workflow from mobile" | 4 |
| `wording` | "Verification summary jargon unclear" | 2 |
| `performance` | "Pipeline page >3s load" | 4 |
| `expectation` | "Expected scan to auto-link project" | 3 |
| `mobile` | "Horizontal scroll on tablet landscape" | 3 |
| `offline` | "Sync failed silently" | 5 |
| `ai` | "LootLord cited wrong grant amount" | 5 |

## Severity scale

| Level | Meaning | Response |
|-------|---------|----------|
| 1 | Minor annoyance | Log only |
| 2 | Slows work slightly | Weekly review |
| 3 | Repeatable friction | Prioritize if ≥3 reports |
| 4 | Blocks workflow | Fix in current sprint |
| 5 | Data loss / trust / security | **Stop-ship** until resolved |

## Prioritization formula

```
priority_score = severity × frequency × users_affected
```

Schedule fixes when `priority_score ≥ 12` or any severity-5 issue exists.

## Workflow abandonment signals

Record when user stops at:

- Viewed opportunity but never opened verification
- Saved but never created project
- Project created but no application outcome within 30 days (if deadline exists)
- Applied but no award recorded when external outcome known

Abandonment without external blockers → UX friction investigation.
