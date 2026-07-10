import type { FundingSourceType, CompatibilityResult } from "./types";
import { FUNDING_SOURCE_LABELS } from "./types";

export interface SourcePair {
  sourceA: { id: string; sourceType: FundingSourceType; name: string; cannotCombineWith?: FundingSourceType[] };
  sourceB: { id: string; sourceType: FundingSourceType; name: string; cannotCombineWith?: FundingSourceType[] };
}

/** Known incompatibility rules — never recommend combining prohibited pairs */
const INCOMPATIBLE_PAIRS: [FundingSourceType, FundingSourceType, string][] = [
  ["TAX_CREDIT", "REBATE", "Federal tax credits often cannot be combined with the same rebate for identical equipment — verify IRS and program rules"],
  ["TAX_CREDIT", "UTILITY_INCENTIVE", "Tax credits and utility incentives may be mutually exclusive for the same upgrade — requires verification"],
  ["GRANT", "GRANT", "Multiple grants from the same program typically cannot be stacked — verify each grant's stacking rules"],
  ["FORGIVABLE_LOAN", "GRANT", "Forgivable loans and grants for the same project may be prohibited — verify program terms"],
  ["CROWDFUNDING", "GRANT", "Crowdfunding may affect grant eligibility — track separately and verify rules"],
];

const VERIFICATION_PAIRS: [FundingSourceType, FundingSourceType, string][] = [
  ["GRANT", "LOW_INTEREST_LOAN", "Grants and loans can often be combined but require verification of each program's rules"],
  ["GRANT", "REBATE", "Grants and rebates may be combinable — verify stacking rules with each provider"],
  ["REBATE", "MANUFACTURER_INCENTIVE", "Rebates and manufacturer incentives may overlap — verify before claiming both"],
  ["LOW_INTEREST_LOAN", "TRADITIONAL_FINANCING", "Multiple financing sources require lender approval — verify terms"],
  ["GRANT", "TAX_CREDIT", "Grants may reduce tax credit basis — verify with tax professional"],
];

const ALWAYS_COMPATIBLE: FundingSourceType[] = [
  "OWNER_INVESTMENT",
  "SAVINGS",
];

export function checkCompatibility(pair: SourcePair): {
  result: CompatibilityResult;
  reason: string;
  evidence: string;
} {
  const { sourceA, sourceB } = pair;
  const types = [sourceA.sourceType, sourceB.sourceType] as const;

  if (sourceA.id === sourceB.id) {
    return { result: "CANNOT_COMBINE", reason: "Same funding source", evidence: "Cannot combine a source with itself" };
  }

  for (const t of ALWAYS_COMPATIBLE) {
    if (types[0] === t || types[1] === t) {
      return {
        result: "CAN_COMBINE",
        reason: `${FUNDING_SOURCE_LABELS[t]} typically stacks with other sources`,
        evidence: "Owner investment and savings are generally combinable",
      };
    }
  }

  if (sourceA.cannotCombineWith?.includes(sourceB.sourceType)) {
    return {
      result: "CANNOT_COMBINE",
      reason: `${sourceA.name} explicitly prohibits combining with ${sourceB.sourceType}`,
      evidence: "User-defined or program-specified restriction",
    };
  }
  if (sourceB.cannotCombineWith?.includes(sourceA.sourceType)) {
    return {
      result: "CANNOT_COMBINE",
      reason: `${sourceB.name} explicitly prohibits combining with ${sourceA.sourceType}`,
      evidence: "User-defined or program-specified restriction",
    };
  }

  for (const [a, b, reason] of INCOMPATIBLE_PAIRS) {
    if ((types[0] === a && types[1] === b) || (types[0] === b && types[1] === a)) {
      return { result: "CANNOT_COMBINE", reason, evidence: "Known program restriction" };
    }
  }

  for (const [a, b, reason] of VERIFICATION_PAIRS) {
    if ((types[0] === a && types[1] === b) || (types[0] === b && types[1] === a)) {
      return { result: "REQUIRES_VERIFICATION", reason, evidence: "Common stacking scenario — verify with providers" };
    }
  }

  return {
    result: "UNKNOWN",
    reason: "Compatibility not determined — verify with each funding provider",
    evidence: "No rule matched for this source pair",
  };
}

export function checkAllCompatibilities(
  sources: SourcePair["sourceA"][]
): { sourceAId: string; sourceBId: string; result: CompatibilityResult; reason: string; evidence: string }[] {
  const checks: ReturnType<typeof checkAllCompatibilities> = [];
  for (let i = 0; i < sources.length; i++) {
    for (let j = i + 1; j < sources.length; j++) {
      const check = checkCompatibility({ sourceA: sources[i], sourceB: sources[j] });
      checks.push({
        sourceAId: sources[i].id,
        sourceBId: sources[j].id,
        ...check,
      });
    }
  }
  return checks;
}

export function canIncludeInStack(
  source: SourcePair["sourceA"],
  existingSources: SourcePair["sourceA"][]
): { allowed: boolean; blockingSource?: string; reason?: string } {
  for (const existing of existingSources) {
    const check = checkCompatibility({ sourceA: source, sourceB: existing });
    if (check.result === "CANNOT_COMBINE") {
      return { allowed: false, blockingSource: existing.name, reason: check.reason };
    }
  }
  return { allowed: true };
}
