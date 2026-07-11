import type { GraphNodeType, GraphEdgeType, RelationshipConfidence, EvidenceType } from "@/generated/prisma/client";

export type { GraphNodeType, GraphEdgeType, RelationshipConfidence, EvidenceType };

export interface GraphNodeData {
  id: string;
  nodeType: GraphNodeType;
  label: string;
  externalId?: string;
  description?: string;
  industry?: string;
  state?: string;
  city?: string;
}

export interface GraphEdgeData {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  edgeType: GraphEdgeType;
  confidence: RelationshipConfidence;
  isObserved: boolean;
  reason: string;
  source: string;
  lastVerifiedAt?: Date | null;
}

export interface RelationshipExplanation {
  relationshipType: GraphEdgeType;
  confidence: RelationshipConfidence;
  evidence: string[];
  source: string;
  reason: string;
  dateLastVerified: Date | null;
  isObserved: boolean;
}

export interface ExplorerSection {
  title: string;
  items: {
    id: string;
    label: string;
    nodeType?: GraphNodeType;
    confidence: RelationshipConfidence;
    reason: string;
    href?: string;
  }[];
}

export interface DependencyChain {
  id: string;
  label: string;
  steps: { label: string; nodeId?: string; confidence: RelationshipConfidence; isRequired: boolean }[];
}

export interface OpportunityChainStep {
  order: number;
  label: string;
  nodeType: GraphNodeType;
  description: string;
  opportunityId?: string;
}

export interface AlternativeSuggestion {
  opportunityId: string;
  title: string;
  reason: string;
  confidence: RelationshipConfidence;
  explanation: string;
  category: string;
  estimatedValue: number;
}

export interface GoalRoadmap {
  goal: string;
  slug: string;
  description: string;
  steps: OpportunityChainStep[];
}

export interface IndustryCluster {
  industry: string;
  slug: string;
  name: string;
  description: string;
  opportunityCount: number;
  topCategories: string[];
}

export interface GeographicCluster {
  location: string;
  state: string;
  city: string;
  opportunityCount: number;
  programs: string[];
}

export interface PatternInsight {
  pattern: string;
  description: string;
  evidence: string;
  confidence: RelationshipConfidence;
  count: number;
}

export interface GraphVisualizationNode {
  id: string;
  label: string;
  type: GraphNodeType;
  x?: number;
  y?: number;
}

export interface GraphVisualizationEdge {
  id: string;
  source: string;
  target: string;
  label: GraphEdgeType;
  confidence: RelationshipConfidence;
  dashed: boolean;
}

export const CONFIDENCE_LABELS: Record<RelationshipConfidence, string> = {
  CONFIRMED: "Confirmed",
  LIKELY: "Likely",
  POSSIBLE: "Possible",
};

export const CONFIDENCE_COLORS: Record<RelationshipConfidence, string> = {
  CONFIRMED: "text-emerald-600",
  LIKELY: "text-amber-600",
  POSSIBLE: "text-muted-foreground",
};

export const OIN_DISCLAIMER =
  "Relationships are labeled confirmed, likely, or possible. Always verify program compatibility before combining opportunities.";

export const EDGE_TYPE_LABELS: Record<GraphEdgeType, string> = {
  FUNDS: "Funds",
  OFFERS: "Offers",
  REQUIRES: "Requires",
  REPLACES: "Replaces",
  COMPLEMENTS: "Complements",
  RELATED_TO: "Related To",
  LOCATED_IN: "Located In",
  AVAILABLE_IN: "Available In",
  MANAGED_BY: "Managed By",
  PROVIDED_BY: "Provided By",
  COMPATIBLE_WITH: "Compatible With",
  POTENTIALLY_COMPATIBLE_WITH: "Potentially Compatible",
  SUPERSEDES: "Supersedes",
  DEPENDS_ON: "Depends On",
  EXPIRES_BEFORE: "Expires Before",
  FREQUENTLY_USED_TOGETHER: "Frequently Used Together",
  FREQUENTLY_VIEWED_TOGETHER: "Frequently Viewed Together",
  USER_SELECTED_TOGETHER: "User Selected Together",
  USER_COMPLETED_TOGETHER: "User Completed Together",
};
