import type {
  RankableOpportunityInput,
  RankingAdjustment,
  UserRankingResult,
} from "./types";
import { getContextWeights, RADAR_SEVERITY_BOOST } from "./config";
import { computeFactors, weightedRankScore } from "./factors";
import { evaluateSuppression } from "./suppression";
import { buildRankingExplanation, rankBandFromScore } from "./explain";
import { RANKING_VERSION } from "./version";
import type { RankForUserInput } from "./types";

export function rankForUser(input: RankForUserInput): UserRankingResult[] {
  const { opportunities, options } = input;
  const now = options.now ?? new Date();
  const weights = getContextWeights(options.context);
  const results: UserRankingResult[] = [];

  for (const opp of opportunities) {
    const suppression = evaluateSuppression(opp, options.context, now);
    if (suppression.suppressed && !options.includeSuppressed) {
      results.push(buildSuppressedResult(opp, options.context, suppression.reason!, now));
      continue;
    }

    const factors = computeFactors(opp, weights, options.query, now);
    let rankScore = weightedRankScore(factors);
    const boosts: RankingAdjustment[] = [];
    const penalties: RankingAdjustment[] = [];

    if (opp.confirmedIneligible) {
      penalties.push({ label: "Ineligible", delta: -100, explanation: "Confirmed ineligible" });
      rankScore = 0;
    } else if (opp.matchScore < 30) {
      penalties.push({
        label: "Weak match",
        delta: -15,
        explanation: "Very weak profile match",
      });
      rankScore = Math.max(0, rankScore - 15);
    }

    if (opp.radarChangeSeverity) {
      const boost = RADAR_SEVERITY_BOOST[opp.radarChangeSeverity] ?? 0;
      if (boost !== 0) {
        const adj = {
          label: "Radar change",
          delta: boost,
          explanation: `Material radar change (${opp.radarChangeSeverity})`,
        };
        if (boost > 0) boosts.push(adj);
        else penalties.push(adj);
        rankScore = Math.min(100, Math.max(0, rankScore + boost));
      }
    }

    const suppressed = suppression.suppressed;
    const rankBand = rankBandFromScore(rankScore, suppressed);
    const explanation = buildRankingExplanation(
      factors,
      rankScore,
      rankBand,
      boosts,
      penalties,
      suppressed,
      suppression.reason,
    );

    results.push({
      opportunityId: opp.id,
      rankScore: suppressed ? 0 : rankScore,
      rankBand,
      context: options.context,
      version: RANKING_VERSION,
      suppressed,
      suppressionReason: suppression.reason,
      factors: {
        lootQuality: factors.lootQuality,
        profileMatch: factors.profileMatch,
        verificationConfidence: factors.verificationConfidence,
        urgency: factors.urgency,
        projectRelevance: factors.projectRelevance,
        sourceTrust: factors.sourceTrust,
        userPreference: factors.userPreference,
        freshness: factors.freshness,
        businessWealth: factors.businessWealth,
        queryRelevance: factors.queryRelevance,
      },
      boosts,
      penalties,
      reasons: explanation.reasons,
      warnings: explanation.warnings,
      missingInputs: explanation.missingInputs,
      calculatedAt: now,
    });
  }

  return sortRankedResults(results, opportunities);
}

function buildSuppressedResult(
  opp: RankableOpportunityInput,
  context: RankForUserInput["options"]["context"],
  reason: string,
  now: Date,
): UserRankingResult {
  const weights = getContextWeights(context);
  const factors = computeFactors(opp, weights, undefined, now);
  return {
    opportunityId: opp.id,
    rankScore: 0,
    rankBand: "SUPPRESSED",
    context,
    version: RANKING_VERSION,
    suppressed: true,
    suppressionReason: reason,
    factors: {
      lootQuality: factors.lootQuality,
      profileMatch: factors.profileMatch,
      verificationConfidence: factors.verificationConfidence,
      urgency: factors.urgency,
      projectRelevance: factors.projectRelevance,
      sourceTrust: factors.sourceTrust,
      userPreference: factors.userPreference,
      freshness: factors.freshness,
      businessWealth: factors.businessWealth,
      queryRelevance: factors.queryRelevance,
    },
    boosts: [],
    penalties: [{ label: "Suppressed", delta: -100, explanation: reason }],
    reasons: [],
    warnings: [reason],
    missingInputs: factors.missingInputs,
    calculatedAt: now,
  };
}

export function sortRankedResults(
  results: UserRankingResult[],
  opportunities: RankableOpportunityInput[],
): UserRankingResult[] {
  const oppMap = new Map(opportunities.map((o) => [o.id, o]));
  return [...results].sort((a, b) => compareRanked(a, b, oppMap));
}

export function compareRanked(
  a: UserRankingResult,
  b: UserRankingResult,
  oppMap: Map<string, RankableOpportunityInput>,
): number {
  if (a.suppressed !== b.suppressed) return a.suppressed ? 1 : -1;
  if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
  if (b.factors.verificationConfidence.normalized !== a.factors.verificationConfidence.normalized) {
    return b.factors.verificationConfidence.normalized - a.factors.verificationConfidence.normalized;
  }
  if (b.factors.urgency.normalized !== a.factors.urgency.normalized) {
    return b.factors.urgency.normalized - a.factors.urgency.normalized;
  }
  if (b.factors.lootQuality.normalized !== a.factors.lootQuality.normalized) {
    return b.factors.lootQuality.normalized - a.factors.lootQuality.normalized;
  }
  const oa = oppMap.get(a.opportunityId);
  const ob = oppMap.get(b.opportunityId);
  if (oa && ob && ob.updatedAt.getTime() !== oa.updatedAt.getTime()) {
    return ob.updatedAt.getTime() - oa.updatedAt.getTime();
  }
  return a.opportunityId.localeCompare(b.opportunityId);
}
