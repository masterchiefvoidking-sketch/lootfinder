# Context Weight Configuration

**Version:** `ranking-v1`  
**Source:** `src/lib/ranking/config.ts`

All context weights sum to **1.0** (validated by `validateContextWeights()` and `npm run verify:ranking`).

## DISCOVERY

Prioritizes profile match and loot quality.

| Factor | Weight |
|--------|--------|
| lootQuality | 0.25 |
| profileMatch | 0.30 |
| verificationConfidence | 0.15 |
| urgency | 0.10 |
| projectRelevance | 0.05 |
| sourceTrust | 0.05 |
| userPreference | 0.05 |
| freshness | 0.05 |

## SEARCH

Adds query relevance; slightly lower profile match emphasis.

| Factor | Weight |
|--------|--------|
| lootQuality | 0.20 |
| profileMatch | 0.25 |
| verificationConfidence | 0.15 |
| urgency | 0.08 |
| projectRelevance | 0.04 |
| sourceTrust | 0.05 |
| userPreference | 0.03 |
| freshness | 0.05 |
| queryRelevance | 0.15 |

## DASHBOARD

Balanced relevance with urgency for actionability.

| Factor | Weight |
|--------|--------|
| lootQuality | 0.22 |
| profileMatch | 0.22 |
| verificationConfidence | 0.12 |
| urgency | 0.18 |
| projectRelevance | 0.08 |
| sourceTrust | 0.06 |
| userPreference | 0.07 |
| freshness | 0.05 |

## COMMAND_CENTER

Emphasizes urgency and pipeline action.

| Factor | Weight |
|--------|--------|
| lootQuality | 0.18 |
| profileMatch | 0.18 |
| verificationConfidence | 0.12 |
| urgency | 0.22 |
| projectRelevance | 0.12 |
| sourceTrust | 0.06 |
| userPreference | 0.05 |
| freshness | 0.07 |

## EXECUTIVE

Financial impact and strategic fit for ECC.

| Factor | Weight |
|--------|--------|
| lootQuality | 0.29 |
| profileMatch | 0.12 |
| verificationConfidence | 0.10 |
| urgency | 0.18 |
| projectRelevance | 0.10 |
| sourceTrust | 0.08 |
| userPreference | 0.05 |
| freshness | 0.08 |

## RADAR

Material change and freshness for alert ordering.

| Factor | Weight |
|--------|--------|
| lootQuality | 0.18 |
| profileMatch | 0.15 |
| verificationConfidence | 0.13 |
| urgency | 0.18 |
| projectRelevance | 0.08 |
| sourceTrust | 0.08 |
| userPreference | 0.05 |
| freshness | 0.15 |

Plus `RADAR_SEVERITY_BOOST` adjustments in engine.

## PROJECT

Project linkage is primary signal.

| Factor | Weight |
|--------|--------|
| lootQuality | 0.18 |
| profileMatch | 0.15 |
| verificationConfidence | 0.10 |
| urgency | 0.15 |
| projectRelevance | 0.25 |
| sourceTrust | 0.07 |
| userPreference | 0.05 |
| freshness | 0.05 |

## Band Thresholds

| Band | Min Score |
|------|-----------|
| CRITICAL | 90 |
| TOP_PRIORITY | 80 |
| HIGH | 65 |
| MEDIUM | 45 |
| LOW | 25 |
| SUPPRESSED | — |

Bands are **user rank**, distinct from Loot Score bands (e.g. Legendary Loot).
