# Post-Merge Validation

**Status:** Pending merge — update after `main` integration

## Pre-Merge Checklist

- [x] Integration branch validated
- [x] Tree equivalence confirmed
- [x] Migration audit passed
- [ ] Final PR #38 merged to `main`
- [ ] Post-merge `validate:rc0` on `main`
- [ ] RC1 tag prepared

## Post-Merge Commands

```bash
git checkout main
git pull --ff-only origin main
npm install
npx prisma generate
npm run validate:rc0
```

## Results

*(Populated after merge)*

| Check | Result |
|-------|--------|
| Main merge SHA | TBD |
| Tree matches integration | TBD |
| validate:rc0 | TBD |

## RC1 Tag

| Field | Value |
|-------|-------|
| Tag | `v1.0.0-rc1` |
| Target SHA | TBD (post-merge `main` HEAD) |
| Status | Prepared, not yet pushed |
