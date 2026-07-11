import { describe, it, expect, beforeEach } from "vitest";
import { parseCommand } from "./commands/parser";
import { createGrounding, missingDataMessage } from "./grounding/rules";
import { sanitizeCopilotOutput, detectHallucinationRisk } from "./safety/guards";
import { _resetAllSessions, getSessionMemory, updateSessionMemory } from "./memory/session";
import { buildHelpResponse } from "./advisors";

describe("LootLord command parser", () => {
  it("detects daily brief intent", () => {
    const cmd = parseCommand("What should I work on today?");
    expect(cmd.intent).toBe("daily_brief");
    expect(cmd.confidence).toBeGreaterThan(0.5);
  });

  it("detects search with value threshold", () => {
    const cmd = parseCommand("Find grants over $50,000");
    expect(cmd.intent).toBe("search_assistant");
    expect(cmd.params.minValue).toBe(50000);
    expect(cmd.params.category).toBe("GRANTS");
  });

  it("detects connector advisor", () => {
    const cmd = parseCommand("Which connector is failing?");
    expect(cmd.intent).toBe("connector_advisor");
  });

  it("detects business wealth advisor", () => {
    const cmd = parseCommand("What should my construction company apply for this month?");
    expect(cmd.intent).toBe("business_wealth_advisor");
  });

  it("uses session opportunity id", () => {
    const cmd = parseCommand("Explain this opportunity", { currentOpportunityId: "opp-123" });
    expect(cmd.intent).toBe("explain_opportunity");
    expect(cmd.params.opportunityId).toBe("opp-123");
  });
});

describe("LootLord grounding", () => {
  it("requires evidence metadata", () => {
    const g = createGrounding(
      [{ source: "ranking", module: "ranking", label: "score", value: 90 }],
      ["ranking"],
    );
    expect(g.modulesConsulted).toContain("ranking");
    expect(g.version).toBe("lootlord-v1");
  });

  it("missing data message is explicit", () => {
    expect(missingDataMessage("ROI")).toContain("not inferred");
  });
});

describe("LootLord safety", () => {
  it("sanitizes forbidden claims", () => {
    const out = sanitizeCopilotOutput("This has guaranteed approval");
    expect(out).toContain("unverified");
  });

  it("detects hallucination risk", () => {
    const risks = detectHallucinationRisk("guaranteed funding for everyone");
    expect(risks.length).toBeGreaterThan(0);
  });
});

describe("LootLord session memory", () => {
  beforeEach(() => _resetAllSessions());

  it("stores recent commands per session", () => {
    updateSessionMemory("s1", "user-1", { currentTopic: "daily_brief" }, "hello");
    const mem = getSessionMemory("s1", "user-1");
    expect(mem.recentCommands).toContain("hello");
    expect(mem.currentTopic).toBe("daily_brief");
  });

  it("isolates sessions by user", () => {
    getSessionMemory("s1", "user-a");
    const mem = getSessionMemory("s1", "user-b");
    expect(mem.userId).toBe("user-b");
  });
});

describe("LootLord help response", () => {
  it("is grounded", () => {
    const res = buildHelpResponse();
    expect(res.grounding.modulesConsulted).toContain("copilot");
    expect(res.disclaimers.length).toBeGreaterThan(0);
  });
});
