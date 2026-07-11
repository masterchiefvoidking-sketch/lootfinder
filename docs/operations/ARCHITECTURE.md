# Operations Validation Architecture

Campaign 7 adds **no new business logic**. The operations layer reads from canonical systems built in Phases 2A–2G and Campaigns 1–6.

## Read-only orchestration

```
docs/operations/          — protocols, KPIs, checklists (this campaign)
scripts/verify-*.ts       — technical gates (existing + operations)
src/lib/intelligence/     — success metrics aggregation
src/lib/services/reports.ts — financial reporting
src/lib/finance/          — canonical ROI
src/lib/mobile/           — sync/offline status
src/lib/copilot/          — grounded AI (no new reasoning)
```

## Validation flow

```mermaid
flowchart TD
  A[Daily real work] --> B[Pilot journal + in-app data]
  B --> C[Weekly review]
  C --> D{Evidence-backed fix?}
  D -->|Yes| E[Bug fix / tuning only]
  D -->|No| F[Defer to V1.1+]
  C --> G[V1 Release Audit]
  G --> H{Go / No-Go}
  H -->|Go| I[tag v1.0.0 / release/v1.0]
  H -->|No-Go| J[Continue pilot]
```

## Technical vs operational gates

| Gate | Tool | When |
|------|------|------|
| Technical | `validate:campaign-7` | Every commit during pilot |
| Operational | Weekly review + KPI catalog | Weekly |
| Release | `V1_RELEASE_AUDIT.md` | End of pilot |

## Canonical truth preserved

- Finance: `src/lib/finance/` only
- Verification: verification engine only
- Ranking: `src/lib/ranking/` only
- AI: LootLord orchestrator + grounding rules only

No parallel implementations during Campaign 7.
