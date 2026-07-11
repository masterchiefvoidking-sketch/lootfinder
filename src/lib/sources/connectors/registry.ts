/**
 * @deprecated Use `@/lib/connectors/registry` canonical API.
 * Thin compatibility layer for Source Engine pages.
 */
import {
  listConnectorDefinitions,
  getConnectorDefinition as getCanonical,
  type ConnectorDefinition as CanonicalDef,
} from "@/lib/connectors/catalog";
import type { CollectionMethod, OpportunityCategory } from "@/generated/prisma/client";
import { legacyCollectionMethodToCanonical } from "@/lib/connectors/catalog/collection-methods";

export type ParserType =
  | "manual"
  | "csv"
  | "rss"
  | "json_api"
  | "newsletter_text"
  | "url_capture"
  | "none";

export interface SourceConnector {
  id: string;
  name: string;
  category: OpportunityCategory;
  collectionMethod: CollectionMethod;
  allowedFrequency: string;
  parserType: ParserType;
  outputFields: string[];
  riskNotes: string;
  enabled: boolean;
  termsUrl?: string;
  homepageUrl?: string;
  connectorKey: string;
  complianceStatus: string;
  definitionStatus: string;
}

const PARSER_MAP: Record<string, ParserType> = {
  "manual.form": "manual",
  "csv.opportunity": "csv",
  "json.opportunity": "json_api",
  "json.api": "json_api",
  "rss.feed": "rss",
  "newsletter.text": "newsletter_text",
  "url.capture": "url_capture",
};

const CATEGORY_DEFAULT: OpportunityCategory = "GRANTS";

function toSourceConnector(def: CanonicalDef): SourceConnector {
  const legacyId = def.legacySourceId ?? def.key;
  const method = def.collectionMethods[0] ?? "USER_UPLOAD";
  const legacyMethod = canonicalToLegacyCollectionMethod(method);

  return {
    id: legacyId,
    connectorKey: def.key,
    name: def.name,
    category: CATEGORY_DEFAULT,
    collectionMethod: legacyMethod,
    allowedFrequency: def.supportsScheduledSync ? "Daily" : "Manual",
    parserType: def.parserKey ? (PARSER_MAP[def.parserKey] ?? "none") : "none",
    outputFields: ["title", "summary", "sourceUrl"],
    riskNotes: def.compliance.reviewNotes ?? def.description,
    enabled: def.status === "ACTIVE" || def.status === "MANUAL_ONLY",
    termsUrl: def.compliance.termsUrl ?? undefined,
    complianceStatus: def.compliance.status,
    definitionStatus: def.status,
  };
}

function canonicalToLegacyCollectionMethod(method: string): CollectionMethod {
  const map: Record<string, CollectionMethod> = {
    OFFICIAL_API: "OFFICIAL_API",
    PUBLIC_DATASET: "GOVERNMENT_DATASET",
    RSS_FEED: "RSS_FEED",
    USER_UPLOAD: "CSV_DOWNLOAD",
    USER_PASTE: "BROWSER_PASTE",
    MANUAL_FORM: "MANUAL",
    SAVED_URL_REVIEW: "SAVED_SEARCH_URL",
    USER_AUTHORIZED_IMPORT: "MANUAL_IMPORT",
    PUBLIC_WEB_FETCH_ALLOWED: "OFFICIAL_API",
    PROHIBITED: "SCRAPING",
  };
  return map[method] ?? "MANUAL_IMPORT";
}

export const SOURCE_CONNECTORS: SourceConnector[] = listConnectorDefinitions()
  .filter((d) => d.legacySourceId || d.key.startsWith("manual.") || d.key.startsWith("source.") || d.key === "blocked.web.scraper")
  .map(toSourceConnector);

export function getConnector(id: string): SourceConnector | undefined {
  const canonical = getCanonical(id);
  return canonical ? toSourceConnector(canonical) : SOURCE_CONNECTORS.find((c) => c.id === id);
}

export function getEnabledConnectors(): SourceConnector[] {
  return SOURCE_CONNECTORS.filter((c) => c.enabled);
}

export function isCollectionMethodAllowed(method: CollectionMethod): boolean {
  const canonical = legacyCollectionMethodToCanonical(method);
  return canonical !== "PROHIBITED";
}

export function getConnectorsByCategory(category: OpportunityCategory): SourceConnector[] {
  return SOURCE_CONNECTORS.filter((c) => c.category === category);
}
