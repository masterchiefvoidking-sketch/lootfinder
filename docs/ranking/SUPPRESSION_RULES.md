# Suppression Rules

**Version:** `ranking-v1`  
**Implementation:** `src/lib/ranking/suppression.ts`

Suppression runs **before** final ranking. Suppressed opportunities are not deleted; they receive `rankBand: SUPPRESSED`, `rankScore: 0`, and `suppressionReason`.

## Rules

| Condition | Reason | Default Contexts |
|-----------|--------|------------------|
| `isSyntheticDemo` | Synthetic demo record | All |
| `isArchived` | Archived opportunity | All |
| `isExcludedCategory` | Category excluded in preferences | All |
| `isExcludedSource` | Source excluded in preferences | All |
| `confirmedIneligible` | Confirmed ineligible for profile | All |
| `scamRisk >= 8` or `riskLevel === CRITICAL` | High scam or critical risk | All |
| `pipelineStatus === ARCHIVED` | Pipeline archived | All |
| Expired deadline | Expired deadline | DISCOVERY, SEARCH, DASHBOARD, RADAR, PROJECT |
| `radarChangeSeverity === IGNORE` | Radar change marked ignorable | RADAR |

## Context Exceptions

| Context | Expired Opportunities |
|---------|----------------------|
| COMMAND_CENTER | Shown (historical pipeline) |
| EXECUTIVE | Shown (executive review) |
| Others | Suppressed |

## Eligibility vs Weak Match

- **Confirmed ineligible** (`matchScore < 20` in candidate builder) → suppression
- **Weak match** (`matchScore < 30`) → penalty (−15), not automatic suppression
- Unknown eligibility lowers confidence via `missingInputs`, not suppression

## User Exclusions

Intelligence settings `excludedCategories` and `excludedSourceIds` override normal ranking via suppression.
