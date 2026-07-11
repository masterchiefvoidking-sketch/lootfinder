export type ScanRoute =
  | { kind: "url"; url: string }
  | { kind: "equipment"; code: string }
  | { kind: "product"; code: string }
  | { kind: "document"; code: string }
  | { kind: "promotion"; code: string }
  | { kind: "unknown"; raw: string };

const URL_PATTERN = /^https?:\/\//i;

/** Route scanned QR/barcode content without new business logic. */
export function routeScannedCode(raw: string): ScanRoute {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: "unknown", raw: "" };
  if (URL_PATTERN.test(trimmed)) return { kind: "url", url: trimmed };

  const upper = trimmed.toUpperCase();
  if (/^EQP[-_:]/.test(upper) || /^SERIAL[-_:]/.test(upper)) {
    return { kind: "equipment", code: trimmed };
  }
  if (/^SKU[-_:]/.test(upper) || /^UPC[-_:]/.test(upper) || /^\d{8,14}$/.test(trimmed)) {
    return { kind: "product", code: trimmed };
  }
  if (/^DOC[-_:]/.test(upper) || /^PERMIT[-_:]/.test(upper)) {
    return { kind: "document", code: trimmed };
  }
  if (/^PROMO[-_:]/.test(upper) || /REBATE/i.test(trimmed)) {
    return { kind: "promotion", code: trimmed };
  }

  return { kind: "unknown", raw: trimmed };
}

export function scanLabel(route: ScanRoute): string {
  switch (route.kind) {
    case "url":
      return "URL detected";
    case "equipment":
      return "Equipment code";
    case "product":
      return "Product / barcode";
    case "document":
      return "Document reference";
    case "promotion":
      return "Promotion code";
    default:
      return "Scanned code";
  }
}
