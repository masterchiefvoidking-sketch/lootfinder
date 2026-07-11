/** Declared connector capabilities — only include implemented or explicitly manual workflows. */
export const CONNECTOR_CAPABILITIES = [
  "IMPORT_OPPORTUNITIES",
  "IMPORT_SOURCES",
  "IMPORT_DOCUMENTS",
  "IMPORT_NEWSLETTER_TEXT",
  "IMPORT_CSV",
  "IMPORT_JSON",
  "IMPORT_RSS",
  "FETCH_PUBLIC_API",
  "TRACK_SAVED_URL",
  "SYNC_APPLICATION_STATUS",
  "SYNC_CALENDAR_DEADLINES",
  "SYNC_EMAIL_CONFIRMATIONS",
  "EXPORT_DOCUMENTS",
  "EXPORT_REPORTS",
] as const;

export type ConnectorCapability = (typeof CONNECTOR_CAPABILITIES)[number];

export const IMPLEMENTED_CAPABILITIES = new Set<ConnectorCapability>([
  "IMPORT_OPPORTUNITIES",
  "IMPORT_SOURCES",
  "IMPORT_DOCUMENTS",
  "IMPORT_NEWSLETTER_TEXT",
  "IMPORT_CSV",
  "IMPORT_JSON",
  "TRACK_SAVED_URL",
]);

export function assertCapabilityImplemented(cap: ConnectorCapability): void {
  if (!IMPLEMENTED_CAPABILITIES.has(cap)) {
    throw new Error(`Capability ${cap} is declared but not implemented`);
  }
}
