import type { AnalystInput, DealAnalysis } from "../types";

export function analyzeDeal(input: AnalystInput): DealAnalysis {
  const savings =
    input.estimatedValue > 0
      ? `Estimated benefit/value: ${input.estimatedValue.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}`
      : "Savings amount not confirmed";

  let timeSensitivity = "No urgency indicated";
  if (input.deadline) {
    const days = Math.ceil((input.deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    timeSensitivity =
      days <= 3 ? `High — expires in ${days} day(s)` : days <= 14 ? `Moderate — ${days} days remaining` : `Low — ${days} days until deadline`;
  }

  return {
    retailValue: "Retail/comparable pricing not available in current data",
    currentPrice: input.upfrontCost > 0 ? `Upfront cost: ${input.upfrontCost}` : "Price not explicitly stated",
    estimatedSavings: savings,
    comparablePricing: "No comparable pricing data — research market rates independently",
    timeSensitivity,
    inventoryRisk: input.category === "LIQUIDATION" ? "Liquidation — limited availability likely" : "Availability not confirmed",
    warrantyInfo: "Warranty terms not documented — verify before purchase",
    returnPolicy: "Return policy not documented — verify with seller",
    shippingConsiderations: input.locationLimits.includes("pickup")
      ? "Local pickup may be required"
      : "Shipping terms not confirmed",
    bundleOpportunities: input.repeatability >= 6 ? "May offer repeat savings — verify program terms" : "Not identified",
  };
}
