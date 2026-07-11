import type { ReturnPerHourResult } from "./types";
import { calculateCanonicalRoi } from "./roi";
import type { FinancialValue } from "./types";

export function calculateReturnPerHour(
  values: FinancialValue[],
  hoursInvested: number,
  label: "confirmed" | "estimated",
): ReturnPerHourResult {
  if (hoursInvested <= 0) {
    return { amountMinorPerHour: null, hours: hoursInvested, label, status: "NO_HOURS_RECORDED" };
  }

  const roi = calculateCanonicalRoi(values, label);
  const minorPerHour = BigInt(Math.round(Number(roi.netBenefitMinor) / hoursInvested));

  return {
    amountMinorPerHour: minorPerHour,
    hours: hoursInvested,
    label,
    status: "OK",
  };
}
