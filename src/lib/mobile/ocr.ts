/** OCR helpers — store extracted text separately; never overwrite image originals. */

export interface OcrExtractionResult {
  text: string;
  confidence: "high" | "medium" | "low";
  source: "manual" | "heuristic" | "pending";
  fields: Record<string, string>;
}

const MONEY_RE = /\$[\d,]+(?:\.\d{2})?/g;
const DATE_RE = /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\w+ \d{1,2},? \d{4})\b/g;
const URL_RE = /https?:\/\/[^\s]+/gi;

/** Heuristic text extraction from pasted or transcribed capture text. */
export function extractTextFromCapture(input: string): OcrExtractionResult {
  const text = input.trim();
  if (!text) {
    return { text: "", confidence: "low", source: "manual", fields: {} };
  }

  const fields: Record<string, string> = {};
  const amounts = text.match(MONEY_RE);
  if (amounts?.[0]) fields.amount = amounts[0];
  const dates = text.match(DATE_RE);
  if (dates?.[0]) fields.date = dates[0];
  const urls = text.match(URL_RE);
  if (urls?.[0]) fields.url = urls[0];

  const labeled = [
    /rebate/i.test(text) ? "rebate" : null,
    /invoice/i.test(text) ? "invoice" : null,
    /permit/i.test(text) ? "permit" : null,
    /rfp|bid/i.test(text) ? "bid" : null,
    /grant/i.test(text) ? "grant" : null,
  ].filter(Boolean);
  if (labeled[0]) fields.documentType = String(labeled[0]);

  return {
    text,
    confidence: fields.amount || fields.date ? "medium" : "low",
    source: "heuristic",
    fields,
  };
}

export function mergeOcrWithNotes(notes: string, ocrText: string): { notes: string; ocrText: string } {
  return {
    notes: notes.trim(),
    ocrText: ocrText.trim(),
  };
}
