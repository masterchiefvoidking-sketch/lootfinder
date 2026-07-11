# Dependency Audit — Campaign 3

## Command

```bash
npm run verify:dependencies
```

## Policy

- **Fail:** Any critical CVE
- **Fail:** More than 5 high-severity CVEs
- **Warn:** Moderate/low — document and track

## Key Dependencies

| Package | Purpose | Risk Notes |
|---------|---------|------------|
| next-auth | Authentication | Beta channel — monitor releases |
| @prisma/client | ORM | Keep patched |
| bcryptjs | Password hashing | Standard |
| better-sqlite3 | Dev DB | Native module — pin versions |
| zod | Validation | Low risk |

## Unused / Review

- `@auth/prisma-adapter` — installed but JWT strategy does not use Prisma adapter (candidate for removal in Campaign 4)

## Supply Chain

- `postinstall`: `prisma generate` only — no arbitrary script execution
- Lockfile: `package-lock.json` committed

## Transitive Dependencies

Reviewed via `npm audit`. Run `npm audit fix` for non-breaking patches before production deploy.
