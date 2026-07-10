import type { RiskItem } from "./types";
import type { FundingSourceType, FundingValueStatus, ProjectDocumentType } from "./types";

export interface RiskInput {
  sources: { name: string; sourceType: FundingSourceType; valueStatus: FundingValueStatus; applicationDeadline?: Date | null }[];
  documents: { docType: ProjectDocumentType; isRequired: boolean; isCompleted: boolean }[];
  remainingGap: number;
  hasIncompatiblePair: boolean;
  compatibilityUnknowns: number;
}

export function analyzeRisks(input: RiskInput): { risks: RiskItem[]; confidenceScore: number } {
  const risks: RiskItem[] = [];
  let confidence = 80;

  const incompleteDocs = input.documents.filter((d) => d.isRequired && !d.isCompleted);
  if (incompleteDocs.length > 0) {
    risks.push({
      type: "documentation",
      severity: incompleteDocs.length >= 3 ? "high" : "medium",
      message: `${incompleteDocs.length} required document(s) not yet completed`,
      reducesConfidence: 10,
    });
    confidence -= 10;
  }

  const now = Date.now();
  for (const source of input.sources) {
    if (source.applicationDeadline) {
      const daysLeft = Math.ceil((source.applicationDeadline.getTime() - now) / (1000 * 60 * 60 * 24));
      if (daysLeft < 0) {
        risks.push({
          type: "deadline",
          severity: "high",
          message: `Missed deadline for ${source.name}`,
          reducesConfidence: 15,
        });
        confidence -= 15;
      } else if (daysLeft <= 7) {
        risks.push({
          type: "deadline",
          severity: "medium",
          message: `${source.name} deadline in ${daysLeft} day(s)`,
          reducesConfidence: 5,
        });
        confidence -= 5;
      }
    }
    if (source.valueStatus === "ESTIMATED") {
      risks.push({
        type: "eligibility",
        severity: "low",
        message: `${source.name} amount is estimated — eligibility not verified`,
        reducesConfidence: 5,
      });
      confidence -= 3;
    }
  }

  if (input.hasIncompatiblePair) {
    risks.push({
      type: "overlap",
      severity: "high",
      message: "Funding overlap restrictions detected — some sources cannot be combined",
      reducesConfidence: 20,
    });
    confidence -= 20;
  }

  if (input.compatibilityUnknowns > 0) {
    risks.push({
      type: "compatibility",
      severity: "medium",
      message: `${input.compatibilityUnknowns} source pair(s) have unknown compatibility`,
      reducesConfidence: 10,
    });
    confidence -= 10;
  }

  if (input.remainingGap > 0) {
    risks.push({
      type: "budget",
      severity: input.remainingGap > 10000 ? "high" : "medium",
      message: `Funding gap of $${input.remainingGap.toLocaleString()} remains`,
      reducesConfidence: 5,
    });
    confidence -= 5;
  }

  const estimatedOnly = input.sources.every((s) => s.valueStatus === "ESTIMATED");
  if (estimatedOnly && input.sources.length > 0) {
    risks.push({
      type: "estimates",
      severity: "medium",
      message: "All funding amounts are estimates — no confirmed values",
      reducesConfidence: 15,
    });
    confidence -= 15;
  }

  const complexSources = input.sources.filter((s) =>
    ["GRANT", "FORGIVABLE_LOAN", "TAX_CREDIT"].includes(s.sourceType)
  );
  if (complexSources.length >= 3) {
    risks.push({
      type: "complexity",
      severity: "medium",
      message: "Multiple complex funding types increase application burden",
      reducesConfidence: 5,
    });
    confidence -= 5;
  }

  return {
    risks,
    confidenceScore: Math.max(10, Math.min(95, confidence)),
  };
}
