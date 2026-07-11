# LootLord Architecture — Campaign 4

**Version:** `lootlord-v1`

## Principle

LootLord is an **orchestrator**, not a business logic engine. It consumes canonical systems and explains their outputs.

```
User → CopilotPanel → askLootLordAction → orchestrateCopilot
                                              ↓
                                    parseCommand (intent)
                                              ↓
                                    buildCopilotContext
                                              ↓
                                    advisors / tools (canonical APIs)
                                              ↓
                                    CopilotResponse + grounding
```

## Module Layout

```text
src/lib/copilot/
├── context/builder.ts    # Canonical context from owned data
├── commands/parser.ts    # NL intent routing (rule-based)
├── reasoning/orchestrator.ts
├── tools/registry.ts     # Permissioned tool invocations
├── advisors/             # Executive brief, opportunity, project, etc.
├── grounding/rules.ts    # Evidence + citations
├── safety/guards.ts      # Sanitization, hallucination detection
├── memory/session.ts     # Session-only memory (4h TTL)
├── prompting/library.ts  # Reusable prompt templates
└── index.ts
```

## Canonical Systems Consumed

| Module | Canonical Source |
|--------|------------------|
| Ranking | `src/lib/ranking/` |
| Verification | `src/lib/verification/` |
| Financial Truth | `src/lib/finance/` |
| Search | `src/lib/search/`, `discoverySearch` |
| Timeline | `src/lib/timeline/` |
| Analyst | `src/lib/analyst/`, `src/lib/services/analyst.ts` |
| Connectors | `src/lib/services/connectors.ts` |
| Projects | `src/lib/services/planner.ts` |
| Vault | `src/lib/services/vault.ts` |
| ECC | `getCommandCenterStats`, executive dashboard data |

## What LootLord Does NOT Do

- Duplicate ranking calculations
- Recalculate ROI or financial truth
- Run independent verification
- Change workflow state automatically
- Persist long-term memory (Campaign 4)
- Call external LLM APIs (rule-based orchestration in V1 RC)
