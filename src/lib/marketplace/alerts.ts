import type { PriceAlertType } from "./types";

export interface AlertCandidate {
  listingId: string;
  title: string;
  price: number;
  previousPrice?: number;
  estimatedSavings: number;
  dealRating: string;
  expiresAt?: Date | null;
  isNew?: boolean;
  isUpdated?: boolean;
  savingsThreshold?: number;
}

export interface GeneratedAlert {
  alertType: PriceAlertType;
  title: string;
  message: string;
  threshold?: number;
}

export function generateAlerts(candidate: AlertCandidate): GeneratedAlert[] {
  const alerts: GeneratedAlert[] = [];

  if (candidate.isNew) {
    alerts.push({
      alertType: "NEW_MATCH",
      title: `New listing: ${candidate.title}`,
      message: `New matching item listed at $${candidate.price}`,
    });
  }

  if (
    candidate.previousPrice != null &&
    candidate.price < candidate.previousPrice
  ) {
    const drop = candidate.previousPrice - candidate.price;
    alerts.push({
      alertType: "PRICE_DROP",
      title: `Price drop: ${candidate.title}`,
      message: `Price dropped by $${drop} to $${candidate.price}`,
      threshold: drop,
    });
  }

  if (candidate.isUpdated && !candidate.isNew) {
    alerts.push({
      alertType: "LISTING_UPDATED",
      title: `Listing updated: ${candidate.title}`,
      message: "Listing details were recently updated",
    });
  }

  if (candidate.dealRating === "LEGENDARY") {
    alerts.push({
      alertType: "RARE_ITEM",
      title: `Rare deal: ${candidate.title}`,
      message: "Legendary deal rating — unusually good estimated value",
    });
  }

  if (
    candidate.savingsThreshold != null &&
    candidate.estimatedSavings >= candidate.savingsThreshold
  ) {
    alerts.push({
      alertType: "SAVINGS_THRESHOLD",
      title: `Savings alert: ${candidate.title}`,
      message: `Estimated savings of $${candidate.estimatedSavings} exceeds your threshold`,
      threshold: candidate.savingsThreshold,
    });
  }

  if (candidate.expiresAt) {
    const daysLeft = Math.ceil((candidate.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysLeft > 0 && daysLeft <= 3) {
      alerts.push({
        alertType: "EXPIRING_SOON",
        title: `Expiring soon: ${candidate.title}`,
        message: `Listing expires in ${daysLeft} day(s)`,
      });
    }
  }

  return alerts;
}
