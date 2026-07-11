# Verification Ownership Boundaries

| Module | Owns | Consumes from VEE |
|--------|------|-------------------|
| VEE (`verification/`) | Status, evidence, confidence, freshness, conflicts | — |
| Source Intelligence | Source performance, yield, health | Source trust **input** only |
| AI Analyst | Analysis prose, recommendations | `verificationConfidence`, evidence summary |
| Ranking | User prioritization weights | `getVerificationTrustBatch` |
| Radar | Change detection, diffs | Publishes `AUTOMATED_OBSERVATION`; does not verify |
| Financial Truth | Monetary state | Evidence for confirmation only |
| Marketplace | Listing estimates | Separate from opportunity VEE |

## Prohibited

- Analyst `analysisCompleteness` labeled as verification confidence
- Ranking reading `analyses[0].confidenceScore`
- Synthetic evidence in live confidence
- Radar directly setting `VERIFIED_OFFICIAL`
