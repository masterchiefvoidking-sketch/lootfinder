import { SUPPORTED_FILE_TYPES } from "./registry";

export interface FileImportInput {
  fileName: string;
  fileType: string;
  content: string;
}

export interface ParsedImportRow {
  externalId: string;
  recordType: string;
  title: string;
  rawData: Record<string, unknown>;
}

export function detectFileType(fileName: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "xlsx" || ext === "xls") return "excel";
  return ext;
}

export function isSupportedFileType(fileType: string): boolean {
  return SUPPORTED_FILE_TYPES.includes(fileType as (typeof SUPPORTED_FILE_TYPES)[number]);
}

export function parseCsvContent(content: string): ParsedImportRow[] {
  const lines = content.trim().split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
  const rows: ParsedImportRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i]!.split(",").map((v) => v.trim());
    const rawData: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      rawData[h] = values[idx] ?? "";
    });
    const title = String(rawData.title ?? rawData.name ?? `Row ${i}`);
    rows.push({
      externalId: String(rawData.id ?? `csv-${i}`),
      recordType: "opportunity",
      title,
      rawData,
    });
  }

  return rows;
}

export function parseJsonContent(content: string): ParsedImportRow[] {
  const data = JSON.parse(content);
  const items = Array.isArray(data) ? data : [data];
  return items.map((item, i) => ({
    externalId: String(item.id ?? `json-${i}`),
    recordType: item.type ?? "opportunity",
    title: String(item.title ?? item.name ?? `Record ${i}`),
    rawData: item as Record<string, unknown>,
  }));
}

export function processFileImport(input: FileImportInput): ParsedImportRow[] {
  const fileType = detectFileType(input.fileName);

  if (!isSupportedFileType(fileType)) {
    throw new Error(`Unsupported file type: ${fileType}`);
  }

  switch (fileType) {
    case "csv":
    case "xlsx":
    case "xls":
      return parseCsvContent(input.content);
    case "json":
    case "xml":
      return parseJsonContent(input.content);
    default:
      return [{
        externalId: input.fileName,
        recordType: "document",
        title: input.fileName,
        rawData: { fileName: input.fileName, fileType, size: input.content.length },
      }];
  }
}
