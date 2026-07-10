import type { ComparisonRow } from "./types";

export interface ComparableOpportunity {
  id: string;
  title: string;
  estimatedValue: number;
  estimatedTimeMinutes: number;
  effortLevel: string;
  riskLevel: string;
  deadline: Date | null;
  sourceName?: string;
  sourceTrustLevel?: string;
  lootScore: number;
  matchScore: number;
  confidenceScore?: number;
  roiEstimate?: number;
  requiredDocuments: string[];
  eligibility: string;
  projectCompatible?: boolean;
  fundingStackCompatible?: boolean;
}

export function buildComparisonTable(
  opportunities: ComparableOpportunity[]
): { dimensions: ComparisonRow[]; summary: string } {
  const dimensions: ComparisonRow[] = [
    {
      dimension: "Estimated Value",
      values: Object.fromEntries(
        opportunities.map((o) => [o.id, `$${o.estimatedValue.toLocaleString()}`])
      ),
      winner: [...opportunities].sort((a, b) => b.estimatedValue - a.estimatedValue)[0]?.id,
    },
    {
      dimension: "Estimated Time",
      values: Object.fromEntries(
        opportunities.map((o) => [o.id, `${o.estimatedTimeMinutes} min`])
      ),
      winner: [...opportunities].sort((a, b) => a.estimatedTimeMinutes - b.estimatedTimeMinutes)[0]?.id,
    },
    {
      dimension: "Loot Score",
      values: Object.fromEntries(opportunities.map((o) => [o.id, o.lootScore])),
      winner: [...opportunities].sort((a, b) => b.lootScore - a.lootScore)[0]?.id,
    },
    {
      dimension: "Profile Match",
      values: Object.fromEntries(opportunities.map((o) => [o.id, `${o.matchScore}%`])),
      winner: [...opportunities].sort((a, b) => b.matchScore - a.matchScore)[0]?.id,
    },
    {
      dimension: "Risk Level",
      values: Object.fromEntries(opportunities.map((o) => [o.id, o.riskLevel])),
    },
    {
      dimension: "Source Trust",
      values: Object.fromEntries(
        opportunities.map((o) => [o.id, o.sourceTrustLevel ?? "Unknown"])
      ),
    },
    {
      dimension: "Deadline",
      values: Object.fromEntries(
        opportunities.map((o) => [
          o.id,
          o.deadline ? o.deadline.toLocaleDateString() : "None",
        ])
      ),
    },
    {
      dimension: "Required Documents",
      values: Object.fromEntries(
        opportunities.map((o) => [o.id, o.requiredDocuments.length ? o.requiredDocuments.join(", ") : "None listed"])
      ),
    },
    {
      dimension: "Est. ROI",
      values: Object.fromEntries(
        opportunities.map((o) => [o.id, o.roiEstimate != null ? `${o.roiEstimate}%` : "N/A"])
      ),
      winner: [...opportunities]
        .filter((o) => o.roiEstimate != null)
        .sort((a, b) => (b.roiEstimate ?? 0) - (a.roiEstimate ?? 0))[0]?.id,
    },
    {
      dimension: "Project Compatible",
      values: Object.fromEntries(
        opportunities.map((o) => [o.id, o.projectCompatible ? "Yes" : "No"])
      ),
    },
    {
      dimension: "Funding Stack Compatible",
      values: Object.fromEntries(
        opportunities.map((o) => [o.id, o.fundingStackCompatible ? "Yes" : "No"])
      ),
    },
  ];

  const bestValue = [...opportunities].sort((a, b) => b.estimatedValue - a.estimatedValue)[0];
  const easiest = [...opportunities].sort((a, b) => a.estimatedTimeMinutes - b.estimatedTimeMinutes)[0];
  const summary =
    bestValue && easiest
      ? `Comparing ${opportunities.length} opportunities. Highest value: "${bestValue.title}". Quickest: "${easiest.title}".`
      : `Comparing ${opportunities.length} opportunities.`;

  return { dimensions, summary };
}
