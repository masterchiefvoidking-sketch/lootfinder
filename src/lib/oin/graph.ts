import type { GraphNodeData, GraphEdgeData, GraphVisualizationNode, GraphVisualizationEdge } from "./types";
import type { GraphEdgeType, RelationshipConfidence } from "@/generated/prisma/client";

export function buildAdjacencyIndex(edges: GraphEdgeData[]): Map<string, GraphEdgeData[]> {
  const index = new Map<string, GraphEdgeData[]>();
  for (const edge of edges) {
    const existing = index.get(edge.sourceNodeId) ?? [];
    existing.push(edge);
    index.set(edge.sourceNodeId, existing);
  }
  return index;
}

export function traverseGraph(
  startNodeId: string,
  edges: GraphEdgeData[],
  maxDepth = 3,
  edgeTypes?: GraphEdgeType[]
): { nodeIds: Set<string>; path: GraphEdgeData[] } {
  const visited = new Set<string>();
  const path: GraphEdgeData[] = [];
  const queue: { nodeId: string; depth: number }[] = [{ nodeId: startNodeId, depth: 0 }];
  visited.add(startNodeId);

  while (queue.length > 0) {
    const { nodeId, depth } = queue.shift()!;
    if (depth >= maxDepth) continue;

    for (const edge of edges) {
      if (edge.sourceNodeId !== nodeId) continue;
      if (edgeTypes && !edgeTypes.includes(edge.edgeType)) continue;
      path.push(edge);
      if (!visited.has(edge.targetNodeId)) {
        visited.add(edge.targetNodeId);
        queue.push({ nodeId: edge.targetNodeId, depth: depth + 1 });
      }
    }
  }

  return { nodeIds: visited, path };
}

export function getRelatedNodes(
  nodeId: string,
  nodes: GraphNodeData[],
  edges: GraphEdgeData[],
  edgeType?: GraphEdgeType
): { node: GraphNodeData; edge: GraphEdgeData }[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const related: { node: GraphNodeData; edge: GraphEdgeData }[] = [];

  for (const edge of edges) {
    if (edge.sourceNodeId !== nodeId && edge.targetNodeId !== nodeId) continue;
    if (edgeType && edge.edgeType !== edgeType) continue;
    const otherId = edge.sourceNodeId === nodeId ? edge.targetNodeId : edge.sourceNodeId;
    const other = nodeMap.get(otherId);
    if (other) related.push({ node: other, edge });
  }

  return related.sort((a, b) => confidenceScore(b.edge.confidence) - confidenceScore(a.edge.confidence));
}

export function confidenceScore(c: RelationshipConfidence): number {
  return c === "CONFIRMED" ? 3 : c === "LIKELY" ? 2 : 1;
}

export function toVisualization(
  nodes: GraphNodeData[],
  edges: GraphEdgeData[],
  centerId?: string
): { nodes: GraphVisualizationNode[]; edges: GraphVisualizationEdge[] } {
  const centerIdx = centerId ? nodes.findIndex((n) => n.id === centerId) : 0;
  const radius = 120;
  const vizNodes: GraphVisualizationNode[] = nodes.map((n, i) => {
    if (n.id === centerId) return { id: n.id, label: n.label, type: n.nodeType, x: 0, y: 0 };
    const angle = (2 * Math.PI * i) / Math.max(nodes.length - 1, 1);
    return {
      id: n.id,
      label: n.label,
      type: n.nodeType,
      x: Math.round(Math.cos(angle) * radius),
      y: Math.round(Math.sin(angle) * radius),
    };
  });

  const vizEdges: GraphVisualizationEdge[] = edges.map((e) => ({
    id: e.id,
    source: e.sourceNodeId,
    target: e.targetNodeId,
    label: e.edgeType,
    confidence: e.confidence,
    dashed: !e.isObserved,
  }));

  return { nodes: vizNodes, edges: vizEdges };
}

export function validateEdgeIntegrity(edges: GraphEdgeData[], nodeIds: Set<string>): string[] {
  const errors: string[] = [];
  for (const edge of edges) {
    if (!nodeIds.has(edge.sourceNodeId)) errors.push(`Missing source node: ${edge.sourceNodeId}`);
    if (!nodeIds.has(edge.targetNodeId)) errors.push(`Missing target node: ${edge.targetNodeId}`);
    if (edge.sourceNodeId === edge.targetNodeId) errors.push(`Self-loop on ${edge.sourceNodeId}`);
  }
  return errors;
}
