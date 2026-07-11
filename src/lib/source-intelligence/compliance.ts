import type { ComplianceInfo } from "./types";
import type { CollectionMethod, ComplianceStatus } from "@/generated/prisma/client";
import { ALLOWED_COLLECTION_METHODS } from "./types";

export function parseAllowedMethods(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function buildComplianceInfo(source: {
  termsOfUse: string;
  termsRules: string;
  allowedMethods: string;
  frequencyLimit: string;
  manualReviewRequired: boolean;
  complianceStatus: ComplianceStatus;
  collectionMethod: CollectionMethod;
}): ComplianceInfo {
  const allowed = parseAllowedMethods(source.allowedMethods);
  if (allowed.length === 0 && ALLOWED_COLLECTION_METHODS.includes(source.collectionMethod)) {
    allowed.push(source.collectionMethod);
  }

  return {
    termsOfUse: source.termsOfUse || source.termsRules || "No terms documented",
    allowedMethods: allowed,
    frequencyLimit: source.frequencyLimit || "No limit specified",
    manualReviewRequired: source.manualReviewRequired,
    complianceStatus: source.complianceStatus,
    collectionMethod: source.collectionMethod,
  };
}

export function isCollectionAllowed(
  compliance: ComplianceInfo,
  method: CollectionMethod
): { allowed: boolean; reason: string } {
  if (compliance.complianceStatus === "BLOCKED") {
    return { allowed: false, reason: "Source is blocked" };
  }
  if (method === "SCRAPING") {
    return { allowed: false, reason: "Scraping is never permitted" };
  }
  if (compliance.allowedMethods.length > 0 && !compliance.allowedMethods.includes(method)) {
    return {
      allowed: false,
      reason: `Method ${method} not in allowed methods: ${compliance.allowedMethods.join(", ")}`,
    };
  }
  if (!ALLOWED_COLLECTION_METHODS.includes(method)) {
    return { allowed: false, reason: `Method ${method} is not a permitted collection method` };
  }
  return { allowed: true, reason: "Collection method permitted" };
}

export function inferComplianceStatus(
  collectionMethod: CollectionMethod,
  reputation: string
): ComplianceStatus {
  if (collectionMethod === "SCRAPING" || reputation === "BLOCKED" || reputation === "HIGH_RISK") {
    return "BLOCKED";
  }
  if (["OFFICIAL_GOVERNMENT", "VERIFIED", "OFFICIAL_MANUFACTURER"].includes(reputation)) {
    return "COMPLIANT";
  }
  if (collectionMethod === "MANUAL_IMPORT" || collectionMethod === "BROWSER_PASTE") {
    return "COMPLIANT";
  }
  return "NEEDS_REVIEW";
}

export function defaultAllowedMethods(collectionMethod: CollectionMethod): string[] {
  if (collectionMethod === "SCRAPING") return [];
  return [collectionMethod];
}
