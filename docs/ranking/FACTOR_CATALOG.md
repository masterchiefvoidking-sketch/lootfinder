# Ranking Factor Catalog

**Version:** `ranking-v1`

Each factor is normalized to 0–100 before weighting. Missing inputs use neutral values and are listed in `missingInputs`.

| Factor | Label | Raw Input | Normalization | Missing Behavior |
|--------|-------|-----------|---------------|------------------|
| `lootQuality` | Loot Score | `lootScore` 0–100 | Direct scale | 0 if absent |
| `profileMatch` | Profile Match | `matchScore` 0–100 | Direct scale | Neutral; flagged missing if 0 |
| `verificationConfidence` | Verification Confidence | VEE `confidenceScore`, conflicts, freshness | Score + conflict penalty + freshness blend | Falls back to source trust |
| `urgency` | Urgency | `deadline` | `calculateUrgency()` states | NO_DEADLINE → score 30 |
| `projectRelevance` | Project Relevance | Project link boolean → 85/20 | Direct scale | Default 20 |
| `sourceTrust` | Source Trust | `sourceTrustLevel` enum | Trust level map | MEDIUM default |
| `userPreference` | User Preference | Intelligence adaptive score | Direct scale | Neutral 50 |
| `freshness` | Freshness | `updatedAt` | Age decay curve | From timestamp |
| `queryRelevance` | Query Relevance | Title vs query (SEARCH only) | Token overlap score | 0 without query |

## Adjustments (Post-Weight)

| Adjustment | Trigger | Effect |
|------------|---------|--------|
| Confirmed ineligible | `confirmedIneligible` | Suppress or rank 0 |
| Weak match penalty | `matchScore < 30` | −15 rank score |
| Radar severity boost | `radarChangeSeverity` | ± per `RADAR_SEVERITY_BOOST` |

## Suppression (Pre-Rank)

See `SUPPRESSION_RULES.md`. Suppressed items receive `rankBand: SUPPRESSED` and `rankScore: 0`.

## Output per Factor

```ts
{
  raw: number | null;
  normalized: number;      // 0–100
  weight: number;          // context weight
  contribution: number;    // normalized * weight
  label: string;
  explanation: string;
}
```
