import type { AnalystInput, AuctionAnalysis } from "../types";

export function analyzeAuction(input: AnalystInput): AuctionAnalysis {
  const risks: string[] = ["Sold as-is condition typical for auctions"];
  if (!input.isOfficialSource) risks.push("Source verification recommended");
  if (input.locationLimits.includes("pickup") || input.locationLimits.includes("local")) {
    risks.push("Local pickup required — factor in transport costs");
  }

  const premiumEstimate = Math.round(input.estimatedValue * 0.1);

  return {
    currentBid: "Current bid not available in data — check auction platform directly",
    estimatedMarketValue: input.estimatedValue > 0
      ? `Estimated value: ${input.estimatedValue.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })} — independent appraisal recommended`
      : "Market value unknown",
    auctionEndTime: input.deadline
      ? input.deadline.toLocaleString()
      : "End time not confirmed",
    buyerPremiums: "Buyer's premium typically 5–15% — confirm on auction site",
    taxes: "Sales tax and fees vary by jurisdiction — not calculated here",
    shipping: input.locationLimits.includes("pickup") ? "Buyer responsible for pickup/transport" : "Shipping terms not confirmed",
    inspectionAvailability: "Inspect items in person before bidding when possible",
    knownRisks: risks,
    estimatedTotalAcquisitionCost: input.estimatedValue > 0
      ? `Bid + ~${premiumEstimate.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })} estimated premium/fees + transport — verify all costs`
      : "Total acquisition cost cannot be estimated without bid and fee schedule",
  };
}
