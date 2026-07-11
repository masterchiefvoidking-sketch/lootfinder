import type { FundingSourceInput, FundingStackResult, StackItem } from "./types";
import type { FundingSourceType } from "./types";
import { canIncludeInStack, checkCompatibility } from "./compatibility";

const STACK_ORDER: FundingSourceType[] = [
  "MANUFACTURER_INCENTIVE",
  "REBATE",
  "UTILITY_INCENTIVE",
  "TAX_CREDIT",
  "GRANT",
  "SCHOLARSHIP",
  "FORGIVABLE_LOAN",
  "BUSINESS_PROGRAM",
  "LOW_INTEREST_LOAN",
  "TRADITIONAL_FINANCING",
  "OWNER_INVESTMENT",
  "SAVINGS",
  "CROWDFUNDING",
  "OTHER",
];

export function buildFundingStack(
  equipmentCost: number,
  sources: FundingSourceInput[]
): FundingStackResult {
  const warnings: string[] = [];
  const sorted = [...sources]
    .filter((s) => s.amount > 0)
    .sort((a, b) => STACK_ORDER.indexOf(a.sourceType) - STACK_ORDER.indexOf(b.sourceType));

  const included: StackItem[] = [];
  const includedMeta: { id: string; sourceType: FundingSourceType; name: string; cannotCombineWith?: FundingSourceType[] }[] = [];

  for (const source of sorted) {
    const check = canIncludeInStack(
      { id: source.id, sourceType: source.sourceType, name: source.name, cannotCombineWith: source.cannotCombineWith },
      includedMeta
    );

    if (!check.allowed) {
      warnings.push(`Excluded ${source.name}: ${check.reason}`);
      continue;
    }

    let worstCompat: StackItem["compatibility"] = "CAN_COMBINE";
    let compatNote = "Compatible with current stack";

    for (const existing of includedMeta) {
      const pairCheck = checkCompatibility({
        sourceA: { id: source.id, sourceType: source.sourceType, name: source.name, cannotCombineWith: source.cannotCombineWith },
        sourceB: existing,
      });
      if (pairCheck.result === "REQUIRES_VERIFICATION" || pairCheck.result === "UNKNOWN") {
        worstCompat = pairCheck.result;
        compatNote = pairCheck.reason;
      }
    }

    included.push({
      sourceId: source.id,
      sourceType: source.sourceType,
      name: source.name,
      amount: source.amount,
      valueStatus: source.valueStatus,
      sortOrder: included.length,
      compatibility: worstCompat,
      compatibilityNote: compatNote,
    });
    includedMeta.push({
      id: source.id,
      sourceType: source.sourceType,
      name: source.name,
      cannotCombineWith: source.cannotCombineWith,
    });
  }

  const totalIncentives = included
    .filter((i) => !["LOW_INTEREST_LOAN", "TRADITIONAL_FINANCING", "OWNER_INVESTMENT", "SAVINGS", "CROWDFUNDING"].includes(i.sourceType))
    .reduce((s, i) => s + i.amount, 0);

  const estimatedOutOfPocket = Math.max(0, equipmentCost - totalIncentives);

  let confidence = 70;
  if (included.some((i) => i.compatibility === "REQUIRES_VERIFICATION")) confidence -= 15;
  if (included.some((i) => i.compatibility === "UNKNOWN")) confidence -= 20;
  if (included.some((i) => i.valueStatus === "ESTIMATED")) confidence -= 10;
  if (warnings.length > 0) confidence -= 10;

  return {
    equipmentCost,
    items: included,
    estimatedOutOfPocket,
    totalIncentives,
    confidenceScore: Math.max(10, Math.min(95, confidence)),
    warnings,
  };
}
