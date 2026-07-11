# Data Collection — Campaign 7

## Principle

Measure from **canonical systems** — no parallel spreadsheets for financial truth. Pilot journal supplements gaps where instrumentation is incomplete.

## System-of-Record Mapping

| Domain | Canonical source | UI |
|--------|------------------|-----|
| Opportunities | `Opportunity`, `OpportunityScore` | `/watchlist`, `/saved`, ranking |
| Outcomes / financial | `OpportunityOutcome` | `/reports`, `/intelligence` |
| Interactions | `InteractionEvent` | Intelligence service |
| Recommendation quality | `RecommendationFeedback` | Opportunity workspace |
| Timeline / workflow | `TimelineEvent` | `/timeline`, project views |
| Security | `SecurityAuditEvent` | Admin audit (if enabled) |
| Field / mobile | `FieldCapture`, `FieldSyncConflict` | `/field` |
| Connectors | Connector health + `SourceMetrics` | `/sources` |
| AI / LootLord | Copilot session (journal until telemetry added) | Copilot panel |

## Pilot Journal (required gaps)

Until dedicated telemetry exists, maintain a simple log (markdown or spreadsheet):

### AI interaction log

| Date | Intent | Helpful? | Incorrect? | Hallucinated? | Time saved (min) | Notes |
|------|--------|----------|------------|---------------|------------------|-------|

### Friction log

| Date | Screen | Issue type | Description | Severity (1–5) |
|------|--------|------------|-------------|----------------|

### Missed opportunity log

| Date | What was missed | Why missed | Source (if known) |
|------|-----------------|------------|-------------------|

## Recording Outcomes

When real money is saved or earned:

1. Update opportunity outcome in app (`OpportunityOutcome`)
2. Set `valueCaptured` and `timeInvestedMinutes`
3. Confirm reports page reflects change
4. Cross-check with `verify:financial-truth`

## False Positive Flagging

When a recommendation is wrong:

1. Submit `RecommendationFeedback` with `IRRELEVANT` or `NOT_HELPFUL`
2. Add explanation text
3. Log in weekly review false positive count

## Export Queries (SQLite / Prisma)

For weekly review, operators can run:

```sql
-- Outcomes this week
SELECT outcome, COUNT(*), SUM(valueCaptured) FROM OpportunityOutcome
WHERE createdAt >= date('now', '-7 days') GROUP BY outcome;

-- Feedback this week
SELECT rating, COUNT(*) FROM RecommendationFeedback
WHERE createdAt >= date('now', '-7 days') GROUP BY rating;

-- Sync failures
SELECT syncStatus, COUNT(*) FROM FieldCapture GROUP BY syncStatus;
```

Use Prisma Studio or `npx prisma studio` for interactive review.
