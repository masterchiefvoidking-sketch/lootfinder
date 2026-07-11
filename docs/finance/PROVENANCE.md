# Financial Provenance

**Version:** `financial-truth-v1`  
**Implementation:** `src/lib/finance/explain.ts`

## API

```ts
explainFinancialMetric(metric, values): FinancialMetricEvidence
primaryFinancialExplanation(summary): string
```

## Evidence Shape

```ts
type FinancialMetricEvidence = {
  metric: string;
  contributingRecords: Array<{
    sourceType: string;
    sourceId: string;
    amountMinor: bigint;
    state: FinancialValueState;
    included: boolean;
    reason: string;
  }>;
};
```

## Questions Answered

- Which records contributed to this total?
- Which were excluded and why?
- Which values are estimated vs confirmed?

## Security

- All values loaded via `loadFinancialValues()` are scoped by `userId`
- Provenance never exposes another user's `sourceId` records
- Cross-user drill-down is blocked at query layer (`src/lib/finance/query.ts`)

## Display Helper

`primaryFinancialExplanation()` produces human-readable text:

```
Confirmed net benefit: USD 2,350 · Estimated pipeline: USD 18,000 · Receivable: USD 5,000
```
