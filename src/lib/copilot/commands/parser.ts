import type { CopilotIntent, ParsedCommand } from "../types";

const PATTERNS: Array<{ intent: CopilotIntent; patterns: RegExp[]; extract?: (m: RegExpMatchArray, raw: string) => ParsedCommand["params"] }> = [
  {
    intent: "daily_brief",
    patterns: [/what should i work on today/i, /daily brief/i, /today'?s priorities/i, /executive brief/i],
  },
  {
    intent: "priorities",
    patterns: [/top priorities/i, /what to focus on/i, /highest priority/i],
  },
  {
    intent: "explain_ranking",
    patterns: [/why is (?:this|it) ranked/i, /why ranked first/i, /explain (?:the )?ranking/i],
  },
  {
    intent: "explain_opportunity",
    patterns: [/explain (?:this )?opportunit/i, /tell me about (?:this )?opportunit/i, /opportunity advisor/i],
  },
  {
    intent: "compare_opportunities",
    patterns: [/compare (?:these )?opportunit/i, /which is better/i],
  },
  {
    intent: "search_assistant",
    patterns: [/find (.+)/i, /search for (.+)/i, /show (.+) over/i, /show expiring/i],
    extract: (m, raw) => {
      const valueMatch = raw.match(/\$?([\d,]+(?:\.\d+)?)\s*(?:k|thousand)?/i);
      const minValue = valueMatch
        ? parseFloat(valueMatch[1]!.replace(/,/g, "")) * (raw.toLowerCase().includes("k") ? 1000 : 1)
        : undefined;
      const category = /grant/i.test(raw) ? "GRANTS" : /rebate/i.test(raw) ? "REBATES" : undefined;
      return { queryText: m[1] ?? raw, minValue, category };
    },
  },
  {
    intent: "expiring_opportunities",
    patterns: [/expiring/i, /deadline/i, /due soon/i],
  },
  {
    intent: "connector_advisor",
    patterns: [/connector.*fail/i, /which connector/i, /integration.*(issue|health|problem)/i],
  },
  {
    intent: "project_advisor",
    patterns: [/project.*attention/i, /projects need/i, /project advisor/i, /project status/i],
  },
  {
    intent: "funding_status",
    patterns: [/funding.*wait/i, /pending award/i, /funding pipeline/i, /funding status/i],
  },
  {
    intent: "financial_advisor",
    patterns: [/highest roi/i, /explain roi/i, /financial summary/i, /savings/i],
  },
  {
    intent: "verification_advisor",
    patterns: [/verification/i, /confidence/i, /evidence/i, /trust/i],
  },
  {
    intent: "timeline_narrator",
    patterns: [/summarize today/i, /what changed this week/i, /timeline/i, /activity today/i, /this week/i],
    extract: (_m, raw) => ({
      period: /today/i.test(raw) ? "today" : /yesterday/i.test(raw) ? "yesterday" : /week/i.test(raw) ? "week" : "today",
    }),
  },
  {
    intent: "workflow_assistant",
    patterns: [/next (?:step|task|action)/i, /what should i do next/i, /workflow/i, /missing document/i, /approval/i],
  },
  {
    intent: "missing_documents",
    patterns: [/missing document/i, /documents needed/i, /document requirement/i],
  },
  {
    intent: "business_wealth_advisor",
    patterns: [
      /what should .+ apply/i,
      /what should .+ bid/i,
      /which rebates apply/i,
      /what funding am i missing/i,
      /which suppliers have promotions/i,
      /what equipment should i buy/i,
      /business wealth/i,
      /contractor opportunities/i,
      /construction opportunities/i,
    ],
  },
  {
    intent: "general_help",
    patterns: [/help/i, /what can you do/i, /lootlord/i],
  },
];

const OPP_ID = /\b(c[a-z0-9]{20,})\b/i;

export function parseCommand(raw: string, memory?: { currentOpportunityId?: string; currentProjectId?: string }): ParsedCommand {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { intent: "unknown", raw, params: {}, confidence: 0 };
  }

  for (const { intent, patterns, extract } of PATTERNS) {
    for (const pattern of patterns) {
      const m = trimmed.match(pattern);
      if (m) {
        const params = extract ? extract(m, trimmed) : {};
        const oppMatch = trimmed.match(OPP_ID);
        if (oppMatch) params.opportunityId = oppMatch[1];
        else if (memory?.currentOpportunityId) params.opportunityId = memory.currentOpportunityId;
        if (memory?.currentProjectId && !params.projectId) params.projectId = memory.currentProjectId;
        return { intent, raw: trimmed, params, confidence: 0.85 };
      }
    }
  }

  return { intent: "unknown", raw: trimmed, params: {}, confidence: 0.2 };
}
