# Stress Test Report — Campaign 2

## Scales

| Scale | Opportunities | Timeline Events | CI |
|-------|---------------|-----------------|-----|
| small | 500 | 2,000 | ✓ default |
| medium | 5,000 | 20,000 | local |
| full | 10,000 | 50,000 | local |

## Thresholds (small scale)

| Query | Max |
|-------|-----|
| Timeline first page | 1500ms |
| Command Center stats | 2000ms |

## Run

```bash
npm run benchmark
npm run benchmark -- --scale=medium
```

## Full Production Targets (Documented)

| Dataset | Target | Status |
|---------|--------|--------|
| 100k opportunities | <2s dashboard stats | Requires PostgreSQL + `--scale` extension |
| 1M timeline events | <1.5s first page | Cursor pagination ready; full test local only |
| 100k notifications | <1s inbox | Cursor pagination exists |

SQLite single-file limits full 1M stress in CI — architecture supports scale via indexes + pagination.
