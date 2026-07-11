# Synthetic Data Policy

**Version:** `verification-v1`

Synthetic evidence must:

1. Set `EvidenceRecord.isSynthetic = true`
2. Use notes prefix `__SYNTHETIC_DEMO__` as secondary guard
3. Map to evidence type `SYNTHETIC_DEMO`
4. Be excluded by `filterLiveEvidence()` before confidence calculation
5. Never appear in ranking confidence, ECC trust, or live badges

Seed demo conflicts in `seedVeeData()` create synthetic evidence records explicitly marked.

Tests in `verification.test.ts` and `security/verification.test.ts` enforce exclusion.
