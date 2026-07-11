# Ranking Explainability

**Version:** `ranking-v1`  
**Implementation:** `src/lib/ranking/explain.ts`

## User-Facing Hierarchy

```
Top Priority
Strong fit · Official source · Deadline in 6 days
Loot Score: 88
```

- **Band** (`rankBand`) — user priority, not Loot Score band
- **Primary reason** — `primaryRankReason(result)` from top factors
- **Loot Score** — shown separately as distinct input
- **Expandable** — full `reasons`, `warnings`, `missingInputs` available for audit/debug

## Questions Answered

| Question | Field |
|----------|-------|
| Why ranked here? | `reasons[]` |
| What increased rank? | `boosts[]` |
| What reduced rank? | `penalties[]` |
| What is missing? | `missingInputs[]` |
| Which context? | `context` |
| Which version? | `version` |
| Was it suppressed? | `suppressed`, `suppressionReason` |

## Example Output

```
Ranked top priority (82)
Strong construction-business profile match
Verified official source
Due in 6 days
Loot Score 88/100
```

Warnings example: `Verification confidence unavailable`

## Safety

Explanations must not reveal:

- Other users' activity or success rates
- Hidden profile attributes
- Raw financial records or credentials
- Internal database errors

Population-level statistics are not invented.

## UI Integration

`DiscoveryResultCard` shows band badge, primary reason, and Loot Score separately (`src/components/discovery/discovery-result-card.tsx`).
