export const COPILOT_VERSION = "lootlord-v1";

export type CopilotIntent =
  | "daily_brief"
  | "priorities"
  | "explain_ranking"
  | "explain_opportunity"
  | "compare_opportunities"
  | "search_assistant"
  | "workflow_assistant"
  | "project_advisor"
  | "financial_advisor"
  | "verification_advisor"
  | "timeline_narrator"
  | "connector_advisor"
  | "expiring_opportunities"
  | "missing_documents"
  | "highest_roi"
  | "funding_status"
  | "business_wealth_advisor"
  | "general_help"
  | "unknown";

export interface CopilotEvidence {
  source: string;
  module: string;
  recordId?: string;
  label: string;
  value?: string | number | boolean | null;
  timestamp?: string;
}

export interface CopilotGrounding {
  evidence: CopilotEvidence[];
  modulesConsulted: string[];
  missingInformation: string[];
  confidenceLimitations: string[];
  dataTimestamp: string;
  version: string;
}

export interface CopilotRecommendation {
  title: string;
  reason: string;
  evidence: string[];
  expectedBenefit?: string;
  confidence: "high" | "medium" | "low" | "unknown";
  requiredEffort?: string;
  dependencies?: string[];
  blockers?: string[];
}

export interface CopilotResponse {
  intent: CopilotIntent;
  summary: string;
  sections: Array<{ heading: string; body: string; bullets?: string[] }>;
  recommendations: CopilotRecommendation[];
  grounding: CopilotGrounding;
  disclaimers: string[];
  suggestedFollowUps: string[];
}

export interface CopilotSessionMemory {
  sessionId: string;
  userId: string;
  currentTopic?: string;
  currentOpportunityId?: string;
  currentProjectId?: string;
  recentCommands: string[];
  updatedAt: number;
}

export interface CopilotContext {
  userId: string;
  profileId: string | null;
  email: string;
  role: string;
  generatedAt: string;
  version: string;
  stats: {
    totalOpportunities: number;
    legendaryCount: number;
    expiringCount: number;
    wonValue: number;
    successRate: number;
  };
  topPriorities: Array<{ id: string; title: string; rankScore: number; reason: string }>;
  expiringSoon: Array<{ id: string; title: string; daysUntil: number | null }>;
  unreadNotifications: number;
  connectorIssues: Array<{ id: string; name: string; status: string }>;
  verificationIssues: number;
  projectsAtRisk: Array<{ id: string; name: string; reason: string }>;
  financialSummary: {
    totalValueMinor: number;
    pendingMinor: number;
    currency: string;
  } | null;
  recentTimeline: Array<{ id: string; title: string; createdAt: string }>;
  savedSearchCount: number;
}

export interface ToolInvocation {
  tool: string;
  input: Record<string, unknown>;
  userId: string;
}

export interface ToolResult<T = unknown> {
  tool: string;
  ok: boolean;
  data?: T;
  error?: string;
  module: string;
}

export interface ParsedCommand {
  intent: CopilotIntent;
  raw: string;
  params: {
    minValue?: number;
    category?: string;
    opportunityId?: string;
    opportunityIds?: string[];
    projectId?: string;
    period?: "today" | "yesterday" | "week" | "month";
    queryText?: string;
  };
  confidence: number;
}
