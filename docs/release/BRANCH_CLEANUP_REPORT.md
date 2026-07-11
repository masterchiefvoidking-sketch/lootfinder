# Branch Cleanup Report

**Date:** July 11, 2026  
**Status:** Scheduled post-merge

## Policy

Branches are **not deleted** until:

1. Final PR merges to `main`
2. Post-merge validation passes
3. `v1.0.0-rc1` tag created or deferred with documented SHA
4. Recovery SHAs recorded

## Classification After Merge

### Retain (30 days minimum)

| Branch | Reason |
|--------|--------|
| `cursor/rc0-certification-2f90` | Certified RC0 reference |
| `release/lootfinder-v1-rc1` | Integration reference |
| `cursor/campaign-*-2f90` | Stacked PR recovery |
| `cursor/phase-*-2f90` | Phase recovery |

### Delete After Retention (remote)

All `cursor/*` branches superseded by `main` after RC1 tag, **only if**:

- Final integration tree confirmed on `main`
- No open PRs reference the branch
- PR history preserved on GitHub

### Cleanup Date

**2026-08-11** (30 days post-merge) — review and delete superseded remotes.

## Recovery SHAs

| Label | SHA |
|-------|-----|
| RC0 certified | `2841d4281c50186604615439ae58307d5a8562ff` |
| Main pre-integration | `6f520ec8ac6e7d1b7fc6cba2d44844732528767c` |
| Main post-integration | `e5f063065db092b7e29de7f67a6a6126425c83b4` |
