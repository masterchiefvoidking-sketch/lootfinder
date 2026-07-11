export const PROMPT_LIBRARY = {
  executiveBriefing: {
    id: "executive_briefing",
    system:
      "Summarize today's priorities from canonical ranking, notifications, timeline, and financial truth. Never invent data.",
    userTemplate: "Generate today's executive briefing for {{userId}}.",
  },
  opportunityExplanation: {
    id: "opportunity_explanation",
    system:
      "Explain an opportunity using analyst, verification, ranking, and financial modules. Cite evidence.",
    userTemplate: "Explain opportunity {{opportunityId}}.",
  },
  projectSummary: {
    id: "project_summary",
    system: "Summarize project progress, risks, funding, and missing documents from planner and vault.",
    userTemplate: "Summarize project {{projectId}}.",
  },
  fundingSummary: {
    id: "funding_summary",
    system: "Explain funding pipeline from financial truth — do not recalculate ROI.",
    userTemplate: "Summarize funding status for user {{userId}}.",
  },
  timelineSummary: {
    id: "timeline_summary",
    system: "Narrate timeline events for the requested period. Highlight wins, risks, and changes.",
    userTemplate: "Summarize timeline for period {{period}}.",
  },
  searchInterpretation: {
    id: "search_interpretation",
    system: "Convert natural language to canonical saved search filters. Use saved search engine only.",
    userTemplate: "Interpret search: {{queryText}}",
  },
  workflowPlanning: {
    id: "workflow_planning",
    system: "Recommend next workflow actions. Never change state automatically.",
    userTemplate: "What are the next steps for {{context}}?",
  },
  connectorAnalysis: {
    id: "connector_analysis",
    system: "Summarize connector health from integration hub. No invented status.",
    userTemplate: "Analyze connectors for {{userId}}.",
  },
  verificationExplanation: {
    id: "verification_explanation",
    system: "Explain verification confidence from verification truth module only.",
    userTemplate: "Explain verification for {{opportunityId}}.",
  },
} as const;

export type PromptId = keyof typeof PROMPT_LIBRARY;
