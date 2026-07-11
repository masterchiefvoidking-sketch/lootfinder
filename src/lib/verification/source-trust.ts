import type { SourceTrustInput } from "./types";
import { sourceTrustFromInput } from "./confidence";

/** Adapter: Source Intelligence performance → VEE source-trust input */
export function getSourceTrustInput(source: {
  id: string;
  type: string;
  isVerified: boolean;
  trustLevel: string;
  updateFrequency: string;
  url?: string | null;
  opportunityCount: number;
  brokenLinkRate?: number;
  reputation?: string;
}): SourceTrustInput {
  const isOfficial =
    source.type === "GOVERNMENT" ||
    source.type === "SBA" ||
    source.reputation === "VERIFIED";

  return {
    sourceId: source.id,
    isOfficial,
    isVerified: source.isVerified,
    trustLevel: source.trustLevel,
    updateFrequency: source.updateFrequency,
    hasUrl: Boolean(source.url),
    opportunityCount: source.opportunityCount,
    brokenLinkRate: source.brokenLinkRate ?? 0,
  };
}

export function computeSourceTrustScore(input: SourceTrustInput): number {
  return sourceTrustFromInput(input);
}
