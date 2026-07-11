# Release Readiness Checklist — LootFinder V1.0

All items must be **true** for production release. Operational items require pilot evidence.

## Security

- [ ] No critical security issues open (`verify:security`, pen test review)
- [ ] Auth enforced on all mutating server actions (`verify:ownership`)
- [ ] Security headers present (`verify:headers`)
- [ ] Dependencies audited (`verify:dependencies`)
- [ ] No known data-loss paths in sync/offline (`verify:sync`, `verify:offline`)

## Data integrity

- [ ] Canonical financial truth (`verify:financial-truth`)
- [ ] Canonical verification truth (`verify:verification-truth`)
- [ ] No silent overwrite of user work (Campaign 6 conflict model)
- [ ] High-severity data bugs resolved

## Core systems

- [ ] Notifications (`verify:notifications`)
- [ ] Ranking (`verify:ranking`)
- [ ] Saved searches (`verify:saved-searches`)
- [ ] Connectors (`verify:connectors`)
- [ ] Timeline (`verify:timeline`)
- [ ] Business wealth (`verify:business`)
- [ ] Copilot grounding (`verify:copilot`, `verify:grounding`)

## Mobile & field

- [ ] Mobile field ops (`verify:mobile`)
- [ ] Offline queue (`verify:offline`)
- [ ] Sync engine (`verify:sync`)
- [ ] Mobile E2E passes (320–414px, offline capture)

## Quality gates (automated)

```bash
npm run validate:campaign-7
```

- [ ] typecheck
- [ ] lint (0 errors)
- [ ] unit tests
- [ ] integration tests
- [ ] e2e tests
- [ ] build
- [ ] verify:all
- [ ] verify:operations

## Performance

- [ ] `verify:performance` passes
- [ ] No measured regression vs `benchmark:baseline` during pilot
- [ ] Acceptable load under expected opportunity count

## UX & accessibility

- [ ] `verify:ux` passes
- [ ] `verify:accessibility` passes
- [ ] Friction severity-5 issues resolved
- [ ] Documentation current (`docs/operations/`, domain docs)

## Operational evidence (30–90 day pilot)

- [ ] Minimum 30 days daily real-world use
- [ ] 4+ weekly reviews completed
- [ ] Financial impact documented with evidence
- [ ] False positive rate understood and acceptable
- [ ] AI quality: no recurring hallucinations in financial/legal context
- [ ] Core workflows complete end-to-end at least once each
- [ ] Remaining issues documented and explicitly accepted

## Go / No-Go

| Decision | Required sign-off |
|----------|-------------------|
| GO | Operator + engineering + `V1_RELEASE_AUDIT.md` |
| NO-GO | Document blockers; continue pilot or fix |
