import { DEFAULT_CURRENCY } from "./version";

export const ZERO_MINOR = BigInt(0);

/** Convert dollar float from legacy DB fields to integer minor units (cents). */
export function dollarsToMinor(amount: number): bigint {
  if (!Number.isFinite(amount)) return ZERO_MINOR;
  return BigInt(Math.round(amount * 100));
}

/** Convert minor units to display dollars (number for legacy UI). */
export function minorToDollars(minor: bigint): number {
  return Number(minor) / 100;
}

export function formatMinor(minor: bigint, currency = DEFAULT_CURRENCY): string {
  const dollars = minorToDollars(minor);
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(dollars);
}

export function addMinor(...amounts: bigint[]): bigint {
  return amounts.reduce((sum, a) => sum + a, ZERO_MINOR);
}

export function subtractMinor(a: bigint, b: bigint): bigint {
  return a - b;
}

export function isZero(minor: bigint): boolean {
  return minor === ZERO_MINOR;
}
