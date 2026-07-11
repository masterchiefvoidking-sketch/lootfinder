/** Canonical collection methods — single policy vocabulary. */
export const CANONICAL_COLLECTION_METHODS = [
  "OFFICIAL_API",
  "PUBLIC_DATASET",
  "RSS_FEED",
  "USER_UPLOAD",
  "USER_PASTE",
  "MANUAL_FORM",
  "SAVED_URL_REVIEW",
  "USER_AUTHORIZED_IMPORT",
  "PUBLIC_WEB_FETCH_ALLOWED",
  "PROHIBITED",
] as const;

export type CanonicalCollectionMethod = (typeof CANONICAL_COLLECTION_METHODS)[number];

/** Map legacy Prisma CollectionMethod values to canonical methods. */
export function legacyCollectionMethodToCanonical(
  method: string,
): CanonicalCollectionMethod {
  const map: Record<string, CanonicalCollectionMethod> = {
    MANUAL: "MANUAL_FORM",
    OFFICIAL_API: "OFFICIAL_API",
    RSS_FEED: "RSS_FEED",
    CSV_DOWNLOAD: "USER_UPLOAD",
    GOVERNMENT_DATASET: "PUBLIC_DATASET",
    MANUAL_IMPORT: "USER_UPLOAD",
    EMAIL_NEWSLETTER: "USER_PASTE",
    BROWSER_PASTE: "USER_PASTE",
    SAVED_SEARCH_URL: "SAVED_URL_REVIEW",
    SCRAPING: "PROHIBITED",
  };
  return map[method] ?? "USER_AUTHORIZED_IMPORT";
}

export function isAutomaticCollectionMethod(method: CanonicalCollectionMethod): boolean {
  return ![
    "USER_UPLOAD",
    "USER_PASTE",
    "MANUAL_FORM",
    "SAVED_URL_REVIEW",
    "PROHIBITED",
  ].includes(method);
}
