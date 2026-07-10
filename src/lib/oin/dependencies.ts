import type { DependencyChain } from "./types";
import type { RelationshipConfidence } from "@/generated/prisma/client";

export interface DependencyRecord {
  sourceNodeId: string;
  targetNodeId: string;
  label: string;
  sortOrder: number;
  isRequired: boolean;
  confidence: RelationshipConfidence;
}

export const WORK_TRUCK_DEPENDENCIES: DependencyRecord[] = [
  { sourceNodeId: "grant", targetNodeId: "biz-reg", label: "Business Registration", sortOrder: 0, isRequired: true, confidence: "CONFIRMED" },
  { sourceNodeId: "biz-reg", targetNodeId: "tax-id", label: "Tax ID (EIN)", sortOrder: 1, isRequired: true, confidence: "CONFIRMED" },
  { sourceNodeId: "tax-id", targetNodeId: "insurance", label: "Business Insurance", sortOrder: 2, isRequired: true, confidence: "LIKELY" },
  { sourceNodeId: "insurance", targetNodeId: "quote", label: "Project Quote", sortOrder: 3, isRequired: true, confidence: "LIKELY" },
  { sourceNodeId: "quote", targetNodeId: "permit", label: "Permit (if required)", sortOrder: 4, isRequired: false, confidence: "POSSIBLE" },
];

export const BUSINESS_FORMATION_CHAIN: DependencyRecord[] = [
  { sourceNodeId: "formation", targetNodeId: "state-reg", label: "State Registration", sortOrder: 0, isRequired: true, confidence: "CONFIRMED" },
  { sourceNodeId: "state-reg", targetNodeId: "ein", label: "EIN", sortOrder: 1, isRequired: true, confidence: "CONFIRMED" },
  { sourceNodeId: "ein", targetNodeId: "bank", label: "Business Bank Account", sortOrder: 2, isRequired: true, confidence: "LIKELY" },
  { sourceNodeId: "bank", targetNodeId: "grant", label: "Startup Grant", sortOrder: 3, isRequired: false, confidence: "POSSIBLE" },
  { sourceNodeId: "grant", targetNodeId: "equipment-loan", label: "Equipment Loan", sortOrder: 4, isRequired: false, confidence: "LIKELY" },
];

export function buildDependencyChain(
  deps: DependencyRecord[],
  labels: Record<string, string> = {}
): DependencyChain {
  const sorted = [...deps].sort((a, b) => a.sortOrder - b.sortOrder);
  const steps = sorted.map((d) => ({
    label: labels[d.targetNodeId] ?? d.label,
    nodeId: d.targetNodeId,
    confidence: d.confidence,
    isRequired: d.isRequired,
  }));

  return {
    id: "dep-chain",
    label: "Dependency Chain",
    steps,
  };
}

export function detectDependenciesForGoal(goal: string): DependencyRecord[] {
  const lower = goal.toLowerCase();
  if (lower.includes("truck") || lower.includes("vehicle") || lower.includes("fleet")) {
    return WORK_TRUCK_DEPENDENCIES;
  }
  if (lower.includes("business") || lower.includes("startup") || lower.includes("grant")) {
    return BUSINESS_FORMATION_CHAIN;
  }
  return BUSINESS_FORMATION_CHAIN.slice(0, 3);
}

export function dependencyDepth(deps: DependencyRecord[]): number {
  const targets = new Set(deps.map((d) => d.targetNodeId));
  const sources = new Set(deps.map((d) => d.sourceNodeId));
  let depth = 0;
  for (const s of sources) {
    if (!targets.has(s)) depth = Math.max(depth, walkDepth(s, deps, 0));
  }
  return depth;
}

function walkDepth(nodeId: string, deps: DependencyRecord[], depth: number): number {
  const children = deps.filter((d) => d.sourceNodeId === nodeId);
  if (children.length === 0) return depth;
  return Math.max(...children.map((c) => walkDepth(c.targetNodeId, deps, depth + 1)));
}
