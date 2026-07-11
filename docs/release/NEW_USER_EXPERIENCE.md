# New User Experience — RC0

**Evaluated:** July 11, 2026 (seed user walkthrough)

## Can a new user…?

| Task | Status | Friction |
|------|--------|----------|
| Sign in | ✅ | Credentials in README |
| Create profile | ✅ | `/profile` |
| Search opportunities | ✅ | `/discover` |
| Save search | ✅ | `/searches` |
| Discover opportunity | ✅ | Ranking + discover feed |
| Verify opportunity | ✅ | `/verification`, opportunity detail |
| Create project | ✅ | `/projects` |
| Upload document | ✅ | Vault, opportunity attachments |
| View timeline | ✅ | `/timeline` |
| Understand dashboard | ⚠️ | ECC is dense; `/field` clearer for mobile |
| Use AI | ✅ | `/copilot` or command palette "Ask LootLord" |
| Complete workflow | ⚠️ | Multi-route; no single guided wizard |

## Documented Friction

1. **LootLord not in sidebar** — reachable via command palette (⌘K) and `/business`
2. **Many parallel routes** — timeline, reports, connectors have ECC variants
3. **No onboarding tour** — deferred to V1.1
4. **Mobile field ops** — `/field` optimized; other routes vary by viewport
5. **Operational quality unproven** — requires Campaign 7 pilot

## Score: **7/10**

Power users can complete workflows. First-time users benefit from README + command palette. Guided onboarding deferred.

## Pilot Recommendation

Track friction in `docs/operations/FRICTION_RUBRIC.md` during Campaign 7 operational validation.
