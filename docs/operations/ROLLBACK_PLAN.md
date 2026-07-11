# Rollback Plan — V1.0

## Triggers

Execute rollback if any of:

- Critical security vulnerability exploited
- Data loss confirmed in production
- Auth bypass discovered
- >50% sync failure rate sustained >1 hour
- Database migration corruption

## Procedure

1. **Stop traffic** to new deployment (load balancer / platform rollback)
2. **Revert** to previous known-good image/commit
3. **Database:** If migration ran, execute down migration or restore from backup
   - Campaign 6 migrations: `20260711180000_campaign6_mobile_field`
   - Campaign 5 migrations: `20260711160000_campaign5_business_wealth`
   - Restore backup if forward-only migration cannot be reversed safely
4. **Verify** previous version health checks
5. **Communicate** incident per `docs/security/INCIDENT_RESPONSE.md`
6. **Post-mortem** within 48h — root cause, fix, re-release criteria

## Backup requirements

- Daily database backup before any production migration
- Retain 7 days minimum
- Test restore quarterly

## Rollback validation

- Sign-in works
- No data loss for opportunities created before incident
- Field captures either synced or safely queued

## Re-release

Do not re-tag `v1.0.0` until:

- Root cause fixed
- `validate:campaign-7` passes
- Incident post-mortem complete
