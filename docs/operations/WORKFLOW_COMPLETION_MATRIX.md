# Workflow Completion Matrix

## End-to-end pipeline

```mermaid
flowchart LR
  D[Discovery] --> V[Verification]
  V --> P[Project]
  P --> A[Application]
  A --> W[Award]
  W --> F[Financial Outcome]
```

## Stage definitions

| Stage | Entry signal | Exit signal | Canonical models |
|-------|--------------|-------------|------------------|
| Discovery | Opportunity viewed/ranked | User saves or dismisses | `InteractionEvent`, ranking |
| Verification | Verification summary opened | User accepts/rejects | Verification engine, `SavedLoot` |
| Project | Project created/linked | Tasks/docs in progress | `Project`, `ProjectTask` |
| Application | Checklist started / outcome APPLIED | Submitted externally | `ChecklistItem`, `OpportunityOutcome` |
| Award | Outcome APPROVED/WON | Value known | `OpportunityOutcome` |
| Financial Outcome | `valueCaptured` set | Reported in `/reports` | Finance canonical |

## Completion metrics

| Metric | Formula |
|--------|---------|
| Discovery → Verification rate | Verified views / discoveries |
| Verification → Project rate | Projects / verified saves |
| Project → Application rate | APPLIED outcomes / projects |
| Application → Award rate | SUCCESS outcomes / APPLIED |
| Award → Financial rate | valueCaptured set / awards |

Use `calculateSuccessMetrics()` for aggregate success and completion rates.

## Mobile workflow parity

Field workflows must complete same pipeline:

- Capture at supplier → opportunity or project link
- Offline queue → sync → server acknowledgment
- No stage may silently drop data (Campaign 6 guarantee)

## SLA (operational, not technical)

During pilot, record median time between stages. No hard SLA for v1 — establish **baseline** for V1.1 targets.
