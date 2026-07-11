# Integration Migration Audit

**Date:** July 11, 2026  
**Database:** SQLite disposable (`integration-test.db`)

## Migration Inventory (26 total)

| # | Migration | Timestamp |
|---|-----------|-----------|
| 1 | init | 20260709222710 |
| 2 | source_engine | 20260709223612 |
| 3 | scoring_engine_v2 | 20260709224002 |
| 4 | profile_matching | 20260709224247 |
| 5 | command_center | 20260709225434 |
| 6 | ai_analyst | 20260709230708 |
| 7 | personal_intelligence_engine | 20260709231806 |
| 8 | automation_engine | 20260709232808 |
| 9 | source_intelligence_engine | 20260709233700 |
| 10 | wealth_dashboard | 20260709234700 |
| 11 | marketplace_intelligence | 20260709235931 |
| 12 | funding_stack_planner | 20260710001011 |
| 13 | document_vault | 20260710001845 |
| 14 | opportunity_search_engine | 20260710002644 |
| 15 | project_planner | 20260710003920 |
| 16 | knowledge_graph_oin | 20260710004855 |
| 17 | executive_command_center | 20260710010137 |
| 18 | connectors_integration_hub | 20260710012049 |
| 19 | opportunity_radar | 20260710013220 |
| 20 | verification_evidence_engine | 20260710014200 |
| 21 | phase1_security_foundation | 20260710233932 |
| 22 | phase2a_canonical_notifications | 20260711040300 |
| 23 | phase2b_ranking_indexes | 20260711140000 |
| 24 | campaign3_intelligence_goal_ownership | 20260711150000 |
| 25 | campaign5_business_wealth | 20260711160000 |
| 26 | campaign6_mobile_field | 20260711180000 |

## Checks

| Check | Result |
|-------|--------|
| Duplicate timestamps | None |
| Parallel-branch ordering conflicts | None detected |
| Missing dependency migrations | None |
| Clean deploy from zero | **PASS** (`prisma migrate deploy`) |
| Seed idempotent (2× run) | **PASS** |
| Schema ↔ migration agreement | **PASS** |
| Manual intervention required | None |

## Commands

```bash
rm -f integration-test.db
DATABASE_URL="file:./integration-test.db" npx prisma migrate deploy
DATABASE_URL="file:./integration-test.db" npm run db:seed
DATABASE_URL="file:./integration-test.db" npm run db:seed
```

## Note

Local `dev.db` may lag behind tip migrations; integration validation used a fresh disposable database. Production deploy must run `npx prisma migrate deploy`.

## Legacy Tables

Retention of legacy compatibility tables/enums is intentional and documented in `KNOWN_LIMITATIONS.md`.
