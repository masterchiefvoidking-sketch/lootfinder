import type { AnalystInput, GrantAnalysis } from "../types";
import type { ProfileForMatching } from "@/lib/matching";

export function analyzeGrant(input: AnalystInput, profile?: ProfileForMatching): GrantAnalysis {
  const complexity =
    input.paperworkBurden >= 7 ? "High" : input.paperworkBurden >= 4 ? "Moderate" : "Low";

  const confirmed: string[] = [];
  const estimated: string[] = [];

  if (input.eligibility.trim()) {
    confirmed.push(`Stated eligibility: ${input.eligibility.slice(0, 200)}`);
  } else {
    estimated.push("Eligibility criteria not fully documented in available data");
  }

  let likelihood = "Unknown — insufficient data";
  let basis = "No profile or eligibility data to assess";
  if (profile && input.eligibility.trim()) {
    const tags = profile.grantEligibilityTags;
    const text = input.eligibility.toLowerCase();
    const hits = tags.filter((t) => text.includes(t.toLowerCase()));
    if (hits.length > 0) {
      likelihood = "Moderate — profile tags overlap with stated criteria";
      basis = `Matching tags: ${hits.join(", ")}. This is an estimate, not confirmation.`;
      estimated.push(`Profile may align based on tags: ${hits.join(", ")}`);
    } else if (tags.length > 0) {
      likelihood = "Low — limited overlap with profile eligibility tags";
      basis = "Your grant tags do not clearly match stated criteria";
    }
  }

  return {
    eligibility: input.eligibility || "Not specified — verify with official grant documentation",
    requiredDocuments: input.paperworkBurden >= 5
      ? ["Business formation documents", "Financial statements", "Application forms", "Supporting evidence per program"]
      : ["Application form", "Proof of eligibility"],
    applicationComplexity: complexity,
    typicalTimeline: input.deadline
      ? `Application deadline: ${input.deadline.toLocaleDateString()}. Processing timeline not confirmed.`
      : "Timeline unknown — check official program schedule",
    fundingPurpose: input.summary.slice(0, 150) || "Purpose not clearly stated",
    restrictions: input.hasVagueTerms
      ? ["Terms appear vague — restrictions may not be fully disclosed"]
      : ["Verify use-of-funds restrictions with official source"],
    reportingRequirements:
      input.paperworkBurden >= 6
        ? ["Likely ongoing reporting required for grant compliance"]
        : ["Reporting requirements not confirmed"],
    renewability: input.repeatability >= 6 ? "May be repeatable — verify renewal terms" : "Likely one-time — verify",
    profileQualification: { likelihood, basis, isEstimate: true },
  };
}
