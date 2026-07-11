# Repository Health — RC0

**Generated:** 2026-07-11  
**Commit:** `eeaa6e2`

## Metrics

| Metric | Value |
|--------|------:|
| TypeScript LOC (src/) | 439,335 |
| App routes (page.tsx) | 93 |
| Components (.tsx) | 103 |
| Lib modules | 39 |
| Unit test files | 51 |
| Unit tests passing | 626 |
| E2E specs | 11 |
| Verify scripts | 25 |
| Documentation files | 152 |
| Prisma models | 171 |
| Prisma enums | 139 |
| Migrations | 26 |
| Production dependencies | 22 |
| Dev dependencies | 17 |

## Repository Health Score

**100/100**

Scoring weights: test volume, verify coverage, documentation depth, E2E breadth, schema health, CI presence.

## Notes

- Type coverage: enforced via `npm run typecheck` (strict TypeScript)
- Cyclomatic complexity: not instrumented; rely on module tests + verify gates
- Bundle size: run `npm run build` — Next.js production output
- Circular dependencies: no automated scan; no known import cycles in canonical modules

## Refresh

```bash
npm run health:repository
```
