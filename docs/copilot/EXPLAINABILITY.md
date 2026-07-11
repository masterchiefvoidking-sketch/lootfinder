# Explainability — Campaign 4

Every recommendation answers:

| Question | Source |
|----------|--------|
| Why? | `primaryRankReason`, analyst `recommendationReasoning` |
| Based on what? | `grounding.evidence` |
| What evidence? | Verification, ranking, analyst modules |
| What assumptions? | `missingInformation`, analyst `explainability` |
| What happens next? | `executiveSummary.nextBestAction`, workflow advisor |
| What could change? | Ranking warnings, verification limitations |

Opportunity advisor composes: analyst + verification + ranking — never a single opaque score.
