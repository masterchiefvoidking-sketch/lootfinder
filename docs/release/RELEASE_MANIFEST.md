# Release Manifest — LootFinder V1.0.0-rc1

**Date:** July 11, 2026

| Field | Value |
|-------|-------|
| **Version** | 1.0.0-rc1 (main integration) |
| **Commit** | `e5f063065db092b7e29de7f67a6a6126425c83b4` (main merge) |
| **Branch** | `main` |
| **Integration PR** | #38 |
| **RC0 source** | `2841d4281c50186604615439ae58307d5a8562ff` |
| **Schema** | Prisma 7.8.0 |
| **Migrations** | 26 |
| **Features** | 29 major (see `V1_FEATURE_MANIFEST.md`) |
| **Lib modules** | 37 |
| **Routes** | 92 |
| **Unit tests** | 626 |
| **Integration tests** | 69 |
| **E2E tests** | 44 |
| **Verify scripts** | 24 |
| **Coverage** | Not instrumented; confidence via verify gates |
| **Breaking changes** | None for RC0 |
| **Release date** | TBD after merge + operational week |

## Known Limitations

See `KNOWN_LIMITATIONS.md`

## Artifacts Prepared

- `CHANGELOG.md`
- `docs/release/*` (full RC0 suite)
- `.github/workflows/ci.yml`
- `npm run validate:rc0`

## Tag Instructions (manual)

```bash
# After merge to main and final validate:rc0 on main:
git tag -a v1.0.0-rc1 -m "LootFinder V1.0.0 Release Candidate 1"
git push origin v1.0.0-rc1
```

**Do not tag until post-merge validation passes on `main`.**
