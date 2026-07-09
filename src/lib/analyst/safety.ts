export const SAFETY_DISCLAIMERS = [
  "This analysis is based only on information available in LootFinder. It does not guarantee approval, funding, savings, or profits.",
  "Always verify eligibility, terms, and deadlines directly with the official source before acting.",
  "This tool does not replace legal, tax, or financial advice.",
  "Estimated values and qualifications are projections, not confirmations.",
];

export const FORBIDDEN_CLAIMS = [
  "guaranteed approval",
  "guaranteed funding",
  "guaranteed loan approval",
  "guaranteed savings",
  "guaranteed profits",
  "you will definitely qualify",
  "free money with no strings",
];

export function sanitizeAnalysisText(text: string): string {
  let result = text;
  for (const claim of FORBIDDEN_CLAIMS) {
    const regex = new RegExp(claim, "gi");
    result = result.replace(regex, "[unverified — confirm with source]");
  }
  return result;
}

export function ensureNoGuarantees(items: string[]): string[] {
  return items.map(sanitizeAnalysisText);
}
