import { mapCategoryInput } from "@/lib/sources/validation";
import type { OpportunityCategory } from "@/generated/prisma/client";

export interface CsvRow {
  title: string;
  category: OpportunityCategory;
  source: string;
  url: string;
  value: number;
  deadline: string;
  location: string;
  eligibility: string;
  description: string;
}

export interface CsvParseResult {
  rows: CsvRow[];
  errors: { line: number; message: string }[];
}

const CSV_HEADERS = ["title", "category", "source", "url", "value", "deadline", "location", "eligibility", "description"];

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseValue(value: string): number {
  const cleaned = value.replace(/[$,]/g, "").trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export function parseCsv(text: string): CsvParseResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const errors: CsvParseResult["errors"] = [];
  const rows: CsvRow[] = [];

  if (lines.length === 0) {
    return { rows: [], errors: [{ line: 0, message: "CSV is empty" }] };
  }

  const headerFields = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const hasHeader = CSV_HEADERS.some((h) => headerFields.includes(h));
  const startIndex = hasHeader ? 1 : 0;

  if (hasHeader) {
    const missing = CSV_HEADERS.filter((h) => h !== "source" && !headerFields.includes(h));
    if (!headerFields.includes("title")) {
      errors.push({ line: 1, message: "Missing required column: title" });
    }
  }

  for (let i = startIndex; i < lines.length; i++) {
    const lineNum = i + 1;
    const fields = parseCsvLine(lines[i]);
    if (fields.length === 1 && !fields[0]) continue;

    let row: Record<string, string>;
    if (hasHeader) {
      row = {};
      headerFields.forEach((h, idx) => {
        row[h] = fields[idx] ?? "";
      });
    } else {
      row = {
        title: fields[0] ?? "",
        category: fields[1] ?? "",
        source: fields[2] ?? "",
        url: fields[3] ?? "",
        value: fields[4] ?? "0",
        deadline: fields[5] ?? "",
        location: fields[6] ?? "",
        eligibility: fields[7] ?? "",
        description: fields[8] ?? "",
      };
    }

    const title = row.title?.trim() ?? "";
    if (!title) {
      errors.push({ line: lineNum, message: "Missing title" });
      continue;
    }

    const category = mapCategoryInput(row.category ?? "") ?? "FREEBIES";
    rows.push({
      title,
      category,
      source: row.source?.trim() ?? "",
      url: row.url?.trim() ?? "",
      value: parseValue(row.value ?? "0"),
      deadline: row.deadline?.trim() ?? "",
      location: row.location?.trim() ?? "",
      eligibility: row.eligibility?.trim() ?? "",
      description: row.description?.trim() ?? title,
    });
  }

  return { rows, errors };
}

export const CSV_TEMPLATE = `title,category,source,url,value,deadline,location,eligibility,description
SBA Microloan Program,LOANS,SBA,https://www.sba.gov/funding-programs/loans/microloans,50000,2026-12-31,Nationwide,Small business owners,Low-interest microloan up to $50K
EV Charger Tax Credit,TAX_CREDITS,IRS,https://www.irs.gov/credits-deductions,1000,2026-12-31,United States,Property owners,30% tax credit for qualified EV charger install`;
