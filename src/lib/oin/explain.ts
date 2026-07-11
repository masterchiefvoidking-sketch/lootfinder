import type { RelationshipExplanation, GraphEdgeData } from "./types";
import type { EvidenceType } from "@/generated/prisma/client";
import { EDGE_TYPE_LABELS } from "./types";

export interface EvidenceRecord {
  evidenceType: EvidenceType;
  description: string;
  sourceUrl?: string;
  observedAt: Date;
}

export function explainRelationship(
  edge: GraphEdgeData,
  evidence: EvidenceRecord[] = []
): RelationshipExplanation {
  const evidenceDescriptions = evidence.map((e) => {
    const prefix = e.evidenceType === "OBSERVED" ? "[Observed]" : e.evidenceType === "OFFICIAL" ? "[Official]" : "[Inferred]";
    return `${prefix} ${e.description}`;
  });

  if (evidenceDescriptions.length === 0) {
    evidenceDescriptions.push(
      edge.isObserved
        ? "[Observed] Relationship recorded from user or system activity"
        : "[Inferred] Relationship inferred from program rules or category analysis"
    );
  }

  return {
    relationshipType: edge.edgeType,
    confidence: edge.confidence,
    evidence: evidenceDescriptions,
    source: edge.source || "LootFinder Intelligence Network",
    reason: edge.reason || `${EDGE_TYPE_LABELS[edge.edgeType]} relationship between connected entities`,
    dateLastVerified: edge.lastVerifiedAt ?? null,
    isObserved: edge.isObserved,
  };
}

export function confidenceFromEvidence(evidence: EvidenceRecord[]): "CONFIRMED" | "LIKELY" | "POSSIBLE" {
  if (evidence.some((e) => e.evidenceType === "OFFICIAL" || e.evidenceType === "OBSERVED")) return "CONFIRMED";
  if (evidence.some((e) => e.evidenceType === "USER_REPORTED")) return "LIKELY";
  return "POSSIBLE";
}
