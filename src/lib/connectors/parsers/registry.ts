export interface ParserRegistration {
  key: string;
  name: string;
  resourceTypes: string[];
  inputFormat: string;
  outputType: string;
  maxInputBytes: number;
  supportsStreaming: boolean;
}

export const PARSER_REGISTRY: ParserRegistration[] = [
  {
    key: "manual.form",
    name: "Manual Form",
    resourceTypes: ["OPPORTUNITIES"],
    inputFormat: "form",
    outputType: "ImportDraft",
    maxInputBytes: 64_000,
    supportsStreaming: false,
  },
  {
    key: "csv.opportunity",
    name: "CSV Opportunity Parser",
    resourceTypes: ["OPPORTUNITIES"],
    inputFormat: "csv",
    outputType: "ImportDraft[]",
    maxInputBytes: 5_000_000,
    supportsStreaming: true,
  },
  {
    key: "json.opportunity",
    name: "JSON Opportunity Parser",
    resourceTypes: ["OPPORTUNITIES"],
    inputFormat: "json",
    outputType: "ImportDraft[]",
    maxInputBytes: 5_000_000,
    supportsStreaming: false,
  },
  {
    key: "newsletter.text",
    name: "Newsletter Text Parser",
    resourceTypes: ["OPPORTUNITIES"],
    inputFormat: "text",
    outputType: "ImportDraft[]",
    maxInputBytes: 500_000,
    supportsStreaming: false,
  },
  {
    key: "url.capture",
    name: "URL Capture",
    resourceTypes: ["SOURCES", "OPPORTUNITIES"],
    inputFormat: "url",
    outputType: "ImportDraft",
    maxInputBytes: 2_048,
    supportsStreaming: false,
  },
  {
    key: "json.api",
    name: "JSON API Response",
    resourceTypes: ["OPPORTUNITIES"],
    inputFormat: "json",
    outputType: "ImportDraft[]",
    maxInputBytes: 10_000_000,
    supportsStreaming: false,
  },
  {
    key: "rss.feed",
    name: "RSS Feed Parser",
    resourceTypes: ["OPPORTUNITIES"],
    inputFormat: "xml",
    outputType: "ImportDraft[]",
    maxInputBytes: 2_000_000,
    supportsStreaming: true,
  },
  {
    key: "document.upload",
    name: "Document Upload",
    resourceTypes: ["DOCUMENTS"],
    inputFormat: "binary",
    outputType: "DocumentMetadata",
    maxInputBytes: 50_000_000,
    supportsStreaming: true,
  },
];

const byKey = new Map(PARSER_REGISTRY.map((p) => [p.key, p]));

export function getParser(parserKey: string): ParserRegistration | undefined {
  return byKey.get(parserKey);
}

export function listParsers(): ParserRegistration[] {
  return [...PARSER_REGISTRY];
}

export function validateParserRegistration(): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const p of PARSER_REGISTRY) {
    if (seen.has(p.key)) errors.push(`Duplicate parser key: ${p.key}`);
    seen.add(p.key);
  }
  return errors;
}
