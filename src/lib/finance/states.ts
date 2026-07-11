import type { FinancialValueState } from "./types";

/** Legacy ValueStatus → canonical state */
export function mapLegacyValueStatus(status: string): FinancialValueState {
  switch (status) {
    case "CONFIRMED":
      return "CONFIRMED";
    case "EXPECTED":
      return "EXPECTED";
    case "ESTIMATED":
    case "USER_ENTERED":
      return "ESTIMATED";
    default:
      return "UNCLASSIFIED_LEGACY";
  }
}

export function isConfirmedState(state: FinancialValueState): boolean {
  return state === "CONFIRMED" || state === "RECEIVED" || state === "SAVED";
}

export function isEstimatedState(state: FinancialValueState): boolean {
  return (
    state === "ESTIMATED" ||
    state === "EXPECTED" ||
    state === "DISCOVERED" ||
    state === "APPLIED" ||
    state === "APPROVED" ||
    state === "AWARDED" ||
    state === "RECEIVABLE" ||
    state === "UNCLASSIFIED_LEGACY"
  );
}

export function isTerminalNegative(state: FinancialValueState): boolean {
  return state === "CANCELED" || state === "EXPIRED" || state === "REVERSED" || state === "REJECTED";
}

const VALID_TRANSITIONS: Partial<Record<FinancialValueState, FinancialValueState[]>> = {
  ESTIMATED: ["EXPECTED", "CONFIRMED", "CANCELED", "EXPIRED"],
  EXPECTED: ["APPLIED", "CONFIRMED", "CANCELED", "EXPIRED"],
  APPLIED: ["APPROVED", "REJECTED", "CANCELED"],
  APPROVED: ["AWARDED", "RECEIVABLE", "CANCELED"],
  AWARDED: ["RECEIVABLE", "RECEIVED", "CANCELED"],
  RECEIVABLE: ["RECEIVED", "CANCELED", "EXPIRED"],
  RECEIVED: ["CONFIRMED", "REVERSED"],
  SAVED: ["CONFIRMED", "REVERSED"],
  CONFIRMED: ["REVERSED"],
};

export function canTransition(from: FinancialValueState, to: FinancialValueState): boolean {
  if (from === to) return true;
  const allowed = VALID_TRANSITIONS[from];
  return allowed?.includes(to) ?? false;
}

export function assertTransition(from: FinancialValueState, to: FinancialValueState): void {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid financial state transition: ${from} → ${to}`);
  }
}
