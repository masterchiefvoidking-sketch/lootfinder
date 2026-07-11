import type { ReusableAnswerCategory } from "./types";
import { ANSWER_CATEGORY_LABELS } from "./types";

export interface ReusableAnswerRecord {
  id: string;
  category: ReusableAnswerCategory;
  title: string;
  content: string;
}

export function insertReusableAnswer(
  fieldKey: string,
  answers: ReusableAnswerRecord[]
): { value: string; answerId: string; title: string } | null {
  const key = fieldKey.toLowerCase();

  const categoryMap: Record<string, ReusableAnswerCategory> = {
    business_description: "BUSINESS_DESCRIPTION",
    mission: "MISSION_STATEMENT",
    project_description: "PROJECT_DESCRIPTION",
    use_of_funds: "USE_OF_FUNDS",
    owner: "OWNER_BIO",
    revenue: "REVENUE_SUMMARY",
    service_area: "SERVICE_AREA",
    customer: "CUSTOMER_BASE",
    impact: "IMPACT_STATEMENT",
    need: "NEED_STATEMENT",
  };

  for (const [pattern, category] of Object.entries(categoryMap)) {
    if (key.includes(pattern)) {
      const match = answers.find((a) => a.category === category);
      if (match) return { value: match.content, answerId: match.id, title: match.title };
    }
  }

  const titleMatch = answers.find((a) => key.includes(a.title.toLowerCase()));
  if (titleMatch) return { value: titleMatch.content, answerId: titleMatch.id, title: titleMatch.title };

  return null;
}

export function applyAnswerToFields(
  fields: { fieldKey: string; label: string; value: string }[],
  answers: ReusableAnswerRecord[]
): { fieldKey: string; label: string; value: string; source?: string }[] {
  return fields.map((field) => {
    const inserted = insertReusableAnswer(field.fieldKey, answers);
    if (inserted && !field.value) {
      return { ...field, value: inserted.value, source: inserted.title };
    }
    return field;
  });
}

export const DEFAULT_REUSABLE_ANSWERS: { category: ReusableAnswerCategory; title: string; content: string }[] = [
  {
    category: "BUSINESS_DESCRIPTION",
    title: "Business Description",
    content: "A small business providing quality services to local customers.",
  },
  {
    category: "USE_OF_FUNDS",
    title: "Use of Funds",
    content: "Funds will be used for equipment purchase, installation, and related project costs.",
  },
  {
    category: "IMPACT_STATEMENT",
    title: "Impact Statement",
    content: "This project will reduce operating costs and improve service capacity.",
  },
];
