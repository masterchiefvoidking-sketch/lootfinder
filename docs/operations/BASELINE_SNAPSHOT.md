# Baseline Snapshot — Campaign 7 Start

**Captured:** 2026-07-11  
**Commit:** `3740873`  
**Purpose:** Technical baseline before 30–90 day operational pilot. **Not** operational success metrics.

---

## Automated validation (technical)

| Check | Baseline |
|-------|----------|
| Unit tests | 621 passed |
| Integration tests | 66 passed |
| verify:all | PASS |

Re-capture after any bug fix during pilot.

---

## Operational metrics (populate during pilot)

| Metric | Baseline (pre-pilot) | Week 4 | Week 8 | Final |
|--------|---------------------|--------|--------|-------|
| Dollars saved | — | | | |
| Dollars earned | — | | | |
| Grants awarded | 0 | | | |
| Rebates claimed | 0 | | | |
| False positives | — | | | |
| AI helpful rate | — | | | |
| Workflow award rate | — | | | |
| Friction events (sev ≥3) | 0 | | | |
| Sync failures | 0 | | | |

---

## Seed data note

Development database seed data is for **technical verification only**. Operational KPIs must come from real work during the pilot per `PILOT_PROTOCOL.md`.

---

## Commands to refresh technical baseline

```bash
npm run baseline:operations
npm run validate:campaign-7
```
