import type { RiskLevel, RiskFlagType } from "@/generated/prisma/client";

export interface RiskDetectionInput {
  title: string;
  summary: string;
  estimatedValue: number;
  isOfficialSource: boolean;
  hasVerifiedOrg: boolean;
  requiresUpfrontFee: boolean;
  hasVagueTerms: boolean;
  requiresSensitiveInfo: boolean;
  hasHiddenSubscription: boolean;
  hasLongContract: boolean;
  requiresPersonalGuarantee: boolean;
  predatoryApr: boolean;
  fakeGrantLanguage: boolean;
  upfrontCost: number;
  eligibility: string;
  deadline: Date | null;
  sourceUrl: string | null;
}

export interface DetectedRiskFlag {
  type: RiskFlagType;
  severity: RiskLevel;
  explanation: string;
}

const FLAG_DEFINITIONS: Record<
  RiskFlagType,
  { severity: RiskLevel; explanation: string; check: (input: RiskDetectionInput) => boolean }
> = {
  UPFRONT_FEE: {
    severity: "HIGH",
    explanation: "Requires payment before you receive any value — common scam pattern.",
    check: (i) => i.requiresUpfrontFee || i.upfrontCost > 50,
  },
  VAGUE_TERMS: {
    severity: "MEDIUM",
    explanation: "Terms are unclear or missing key details about obligations.",
    check: (i) => i.hasVagueTerms,
  },
  NO_OFFICIAL_SOURCE: {
    severity: "HIGH",
    explanation: "No official government or verified organization backing this offer.",
    check: (i) => !i.isOfficialSource && !i.sourceUrl,
  },
  TOO_GOOD_TO_BE_TRUE: {
    severity: "HIGH",
    explanation: "Value claim seems unrealistic relative to effort required.",
    check: (i) => i.estimatedValue > 50000 && !i.isOfficialSource,
  },
  SENSITIVE_INFO_EARLY: {
    severity: "CRITICAL",
    explanation: "Asks for SSN, bank login, or sensitive data before verification.",
    check: (i) => i.requiresSensitiveInfo,
  },
  HIGH_PRESSURE_DEADLINE: {
    severity: "MEDIUM",
    explanation: "Artificial urgency — deadline is within 24 hours with no clear reason.",
    check: (i) => {
      if (!i.deadline) return false;
      const hours = (i.deadline.getTime() - Date.now()) / (1000 * 60 * 60);
      return hours > 0 && hours < 24 && !i.isOfficialSource;
    },
  },
  HIDDEN_SUBSCRIPTION: {
    severity: "HIGH",
    explanation: "May enroll you in recurring charges not clearly disclosed upfront.",
    check: (i) => i.hasHiddenSubscription,
  },
  LONG_CONTRACT: {
    severity: "MEDIUM",
    explanation: "Long-term contract commitment that may be hard to exit.",
    check: (i) => i.hasLongContract,
  },
  PERSONAL_GUARANTEE: {
    severity: "HIGH",
    explanation: "Requires personal guarantee — puts personal assets at risk.",
    check: (i) => i.requiresPersonalGuarantee,
  },
  PREDATORY_APR: {
    severity: "CRITICAL",
    explanation: "Interest rate or APR appears predatory.",
    check: (i) => i.predatoryApr,
  },
  FAKE_GRANT_LANGUAGE: {
    severity: "CRITICAL",
    explanation: "Uses fake grant language — real grants never require upfront payment.",
    check: (i) => i.fakeGrantLanguage || (i.title.toLowerCase().includes("grant") && i.requiresUpfrontFee),
  },
  NO_CLEAR_ELIGIBILITY: {
    severity: "LOW",
    explanation: "Eligibility requirements are missing or too vague to verify.",
    check: (i) => !i.eligibility || i.eligibility.trim().length < 10,
  },
  NO_VERIFIED_ORG: {
    severity: "MEDIUM",
    explanation: "Organization behind this offer could not be verified.",
    check: (i) => !i.hasVerifiedOrg,
  },
};

export function detectRiskFlags(input: RiskDetectionInput): DetectedRiskFlag[] {
  const flags: DetectedRiskFlag[] = [];

  for (const [type, def] of Object.entries(FLAG_DEFINITIONS) as [RiskFlagType, typeof FLAG_DEFINITIONS[RiskFlagType]][]) {
    if (def.check(input)) {
      flags.push({
        type,
        severity: def.severity,
        explanation: def.explanation,
      });
    }
  }

  const text = `${input.title} ${input.summary}`.toLowerCase();
  if (text.includes("wire transfer") || text.includes("gift card payment")) {
    flags.push({
      type: "TOO_GOOD_TO_BE_TRUE",
      severity: "CRITICAL",
      explanation: "Payment via wire transfer or gift cards is a classic scam indicator.",
    });
  }

  return flags;
}

export function calculateOverallRiskLevel(flags: DetectedRiskFlag[]): RiskLevel {
  if (flags.some((f) => f.severity === "CRITICAL")) return "CRITICAL";
  if (flags.filter((f) => f.severity === "HIGH").length >= 2) return "HIGH";
  if (flags.some((f) => f.severity === "HIGH")) return "HIGH";
  if (flags.length >= 3) return "MEDIUM";
  if (flags.length > 0) return "MEDIUM";
  return "LOW";
}

export function isLikelyScam(flags: DetectedRiskFlag[]): boolean {
  return flags.some(
    (f) =>
      f.severity === "CRITICAL" ||
      (f.type === "UPFRONT_FEE" && f.severity === "HIGH") ||
      f.type === "FAKE_GRANT_LANGUAGE"
  );
}

export function getRiskFlagLabel(type: RiskFlagType): string {
  return type
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}
