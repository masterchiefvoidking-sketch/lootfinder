import type { AnalystInput, ComparisonResult, ComparisonDimension, ComparisonTradeoff } from "./types";
import { analyzeOpportunity } from "./engine";
import type { AnalystContext } from "./types";
import { RECOMMENDATION_LABELS } from "./types";

export function compareOpportunities(
  inputs: AnalystInput[],
  ctx: AnalystContext = {}
): ComparisonResult {
  if (inputs.length < 2) {
    return {
      opportunityIds: inputs.map((i) => i.id),
      dimensions: [],
      tradeoffs: [],
      summary: "Select at least two opportunities to compare.",
      recommendation: "Add more opportunities to the comparison.",
    };
  }

  const analyses = inputs.map((input) => ({ input, result: analyzeOpportunity(input, ctx) }));

  const dimensions: ComparisonDimension[] = [
    {
      dimension: "Estimated Value",
      values: Object.fromEntries(inputs.map((i) => [i.id, `$${i.estimatedValue.toLocaleString()}`])),
      winner: inputs.reduce((a, b) => (a.estimatedValue >= b.estimatedValue ? a : b)).id,
    },
    {
      dimension: "Loot Score",
      values: Object.fromEntries(inputs.map((i) => [i.id, `${i.lootScore}/100`])),
      winner: inputs.reduce((a, b) => (a.lootScore >= b.lootScore ? a : b)).id,
    },
    {
      dimension: "Effort",
      values: Object.fromEntries(
        inputs.map((i) => [i.id, `${i.estimatedTimeMinutes || 60} min (${i.effortLevel})`])
      ),
      winner: inputs.reduce((a, b) =>
        (a.estimatedTimeMinutes || 60) <= (b.estimatedTimeMinutes || 60) ? a : b
      ).id,
    },
    {
      dimension: "Risk",
      values: Object.fromEntries(inputs.map((i) => [i.id, i.riskLevel])),
      winner: inputs.reduce((a, b) => {
        const order = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 };
        return (order[a.riskLevel as keyof typeof order] ?? 2) <=
          (order[b.riskLevel as keyof typeof order] ?? 2)
          ? a
          : b;
      }).id,
    },
    {
      dimension: "Confidence",
      values: Object.fromEntries(
        analyses.map(({ input, result }) => [
          input.id,
          `${result.executiveSummary.confidenceScore}% (${result.executiveSummary.confidenceLevel})`,
        ])
      ),
      winner: analyses.reduce((a, b) =>
        a.result.executiveSummary.confidenceScore >= b.result.executiveSummary.confidenceScore ? a : b
      ).input.id,
    },
    {
      dimension: "Paperwork",
      values: Object.fromEntries(inputs.map((i) => [i.id, `${i.paperworkBurden}/10`])),
      winner: inputs.reduce((a, b) => (a.paperworkBurden <= b.paperworkBurden ? a : b)).id,
    },
    {
      dimension: "Deadline",
      values: Object.fromEntries(
        inputs.map((i) => [i.id, i.deadline ? i.deadline.toLocaleDateString() : "None"])
      ),
    },
    {
      dimension: "AI Recommendation",
      values: Object.fromEntries(
        analyses.map(({ input, result }) => [
          input.id,
          RECOMMENDATION_LABELS[result.executiveSummary.overallRecommendation],
        ])
      ),
    },
  ];

  const tradeoffs: ComparisonTradeoff[] = analyses.map(({ input, result }) => ({
    opportunityId: input.id,
    title: input.title,
    strengths: result.explainability.positiveSignals.slice(0, 4),
    weaknesses: [
      ...result.explainability.negativeSignals.slice(0, 3),
      ...result.explainability.unknownInformation.slice(0, 2).map((u) => `Unknown: ${u}`),
    ],
  }));

  const bestValue = inputs.reduce((a, b) => (a.estimatedValue >= b.estimatedValue ? a : b));
  const bestScore = inputs.reduce((a, b) => (a.lootScore >= b.lootScore ? a : b));
  const lowestEffort = inputs.reduce((a, b) =>
    (a.estimatedTimeMinutes || 60) <= (b.estimatedTimeMinutes || 60) ? a : b
  );

  const summary =
    bestValue.id === bestScore.id
      ? `"${bestValue.title}" leads on both value and score, but compare effort and risk tradeoffs.`
      : `"${bestValue.title}" offers highest value; "${bestScore.title}" has the best loot score. "${lowestEffort.title}" requires the least time.`;

  const applyCandidates = analyses.filter(
    (a) => a.result.executiveSummary.overallRecommendation === "APPLY_NOW"
  );
  const recommendation =
    applyCandidates.length === 1
      ? `Consider prioritizing "${applyCandidates[0].input.title}" — only option with Apply Now recommendation.`
      : applyCandidates.length > 1
        ? `${applyCandidates.length} opportunities warrant action — compare deadlines and fit before choosing.`
        : "No clear winner — research further on top candidates before committing.";

  return {
    opportunityIds: inputs.map((i) => i.id),
    dimensions,
    tradeoffs,
    summary,
    recommendation,
  };
}
