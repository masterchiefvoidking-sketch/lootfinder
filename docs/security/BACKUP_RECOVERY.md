# Backup & Recovery — Campaign 3

## Backups

| Component | V1 RC Approach |
|-----------|----------------|
| Database | Operator-managed (SQLite file copy or PostgreSQL automated backups) |
| Uploaded files | N/A — metadata-only vault |
| Secrets | Environment variable store / secrets manager |

## Restore Procedure

1. Stop application
2. Restore database snapshot to `DATABASE_URL` path
3. Run `npx prisma migrate deploy` to ensure schema version
4. Restart application
5. Verify with `npm run verify:security`

## Migration Rollback

- Revert to previous migration via Prisma migrate or restore DB snapshot
- Campaign 3 migration: `20260711150000_campaign3_intelligence_goal_ownership` (clears orphan goals)

## Failed Deployment Recovery

- Redeploy previous container/image
- Database unchanged if migration not applied

## Corrupt Import Recovery

- Connector execution records track status
- Re-import after fixing source data
- No automatic rollback of partially imported opportunities

## Connector Rollback

- Disable connector installation
- Manual cleanup of imported records if needed

## Limitations

- No point-in-time recovery built into app
- No cross-region replication
- Disaster recovery runbook is operator responsibility
