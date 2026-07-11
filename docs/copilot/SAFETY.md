# Safety — Campaign 4

LootLord inherits analyst safety disclaimers and adds copilot-specific guards.

## Never

- Invent grants, rebates, funding, or deadlines
- Fabricate verification confidence
- Provide legal or tax advice
- Recalculate ROI or financial truth
- Bypass `requireAuthContext` or ownership checks
- Change workflow state without user action

## Guards (`src/lib/copilot/safety/guards.ts`)

- `sanitizeCopilotOutput()` — strips forbidden guarantee phrases
- `detectHallucinationRisk()` — flags guarantee language in output
- `validateToolInvocation()` — blocks unsafe tools and URLs
- `assertNoFabricatedNumbers()` — compares claimed vs canonical values

## Session Memory

- In-process only, 4-hour TTL
- No PII persisted beyond session
- Isolated per userId
