# RC0 Tree Equivalence Report

**Date:** July 11, 2026

## SHAs

| Label | Commit | Tree SHA |
|-------|--------|----------|
| RC0 certified | `2841d4281c50186604615439ae58307d5a8562ff` | `03d2de606f4f4310f8b4b039b29b1c4906ffd9f4` |
| Integration branch (`release/lootfinder-v1-rc1`) | `2841d4281c50186604615439ae58307d5a8562ff` | `03d2de606f4f4310f8b4b039b29b1c4906ffd9f4` |

## Result

**IDENTICAL** — commit and tree SHA match exactly.

## File Statistics

| Metric | Value |
|--------|------:|
| Changed files vs `main` | 844 |
| Insertions vs `main` | 100,720 |
| Deletions vs `main` | 1 |
| Added files (integration vs RC0) | 0 |
| Removed files (integration vs RC0) | 0 |
| Modified files (integration vs RC0) | 0 |

## Integration Strategy

**Strategy A — Rebase certified tip onto main**

- RC0 contains the complete linear stack (41 commits from initial commit).
- `origin/main` is the merge-base; rebase was a no-op.
- Integration branch created directly from RC0 certified SHA.

## Differences from RC0

| File | Reason |
|------|--------|
| *(none)* | Trees are byte-identical |

## Certification Impact

**None.** Integration branch preserves certified RC0 behavior exactly.
