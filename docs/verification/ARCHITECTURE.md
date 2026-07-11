# Canonical Verification Architecture

**Version:** `verification-v1`

## Flow

```
Typed evidence (EvidenceRecord, attachments, source trust input)
    ↓ projectDbEvidence() / buildEvidenceFromOpportunity()
Canonical evidence projections (synthetic excluded)
    ↓ calculateVerificationConfidence() + calculateFreshness() + detectConflicts()
VerificationSummary
    ↓ consumers
VEE Dashboard / Analyst / Ranking / ECC / Search
```

## APIs

- `verifyOpportunity()` — `services/vee.ts` (writes DB, uses canonical formulas)
- `getVerificationSummary()` — `verification/query.ts`
- `getVerificationTrustBatch()` — batch for ranking
- `buildVerificationSummary()` — pure summary builder
- `calculateVerificationConfidence()` — canonical confidence
- `explainVerification()` — provenance text

## Ownership

| Owner | Responsibility |
|-------|----------------|
| VEE (`verification/`) | Status, evidence, confidence, freshness, conflicts |
| Source Intelligence | Source performance metrics (input only) |
| AI Analyst | Plain-language analysis; `analysisCompleteness` separate from VEE |
| Ranking | Consumes VEE outputs; no independent verification math |

## Synthetic Isolation

Evidence with `isSynthetic=true` or `notes` prefix `__SYNTHETIC_DEMO__` excluded from live confidence, ranking, and ECC trust summaries.
