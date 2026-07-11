# Grounding Model — Campaign 4

Every LootLord response includes a `CopilotGrounding` object:

| Field | Purpose |
|-------|---------|
| `evidence` | Canonical sources cited (module, label, value, recordId) |
| `modulesConsulted` | Which systems were queried |
| `missingInformation` | Explicit gaps — never guessed |
| `confidenceLimitations` | Warnings when data is incomplete |
| `dataTimestamp` | When context was built |
| `version` | `lootlord-v1` |

## Rules

1. If data is missing, say so via `missingDataMessage()`.
2. Financial answers cite `financial_truth` — never recalculated.
3. Verification answers cite `verification` module scores.
4. Rankings cite `ranking-v1` scores and reasons.
5. Search results cite `discovery` / `saved_search` engine.
6. Forbidden guarantee language is sanitized.

## Response Shape

```typescript
interface CopilotResponse {
  summary: string;
  sections: { heading, body, bullets? }[];
  recommendations: { reason, evidence, confidence, blockers? }[];
  grounding: CopilotGrounding;
  disclaimers: string[];
}
```
