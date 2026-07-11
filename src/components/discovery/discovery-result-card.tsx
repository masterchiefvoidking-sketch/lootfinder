import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { SEARCH_CATEGORY_LABELS } from "@/lib/discovery/types";
import type { RankedResult } from "@/lib/discovery/types";

function formatRankBand(band?: string): string | null {
  if (!band || band === "SUPPRESSED") return null;
  return band
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}
import type { OpportunityCategory } from "@/generated/prisma/client";
import { Sparkles, MapPin, Clock } from "lucide-react";

interface DiscoveryResultCardProps {
  id: string;
  title: string;
  summary: string;
  category: OpportunityCategory;
  estimatedValue: number;
  lootScore?: number;
  matchScore?: number;
  deadline?: Date | null;
  locationLimits?: string;
  ranking: RankedResult;
  compareIds?: string[];
}

export function DiscoveryResultCard({
  id,
  title,
  summary,
  category,
  estimatedValue,
  lootScore,
  matchScore,
  deadline,
  locationLimits,
  ranking,
  compareIds = [],
}: DiscoveryResultCardProps) {
  const compareUrl = compareIds.length
    ? `/discover/compare?ids=${[...compareIds, id].slice(0, 4).join(",")}`
    : `/discover/compare?ids=${id}`;

  return (
    <Card className="hover:border-primary/40 transition-colors">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm leading-snug">
            <Link href={`/opportunities/${id}`} className="hover:text-primary">
              {title}
            </Link>
          </CardTitle>
          {lootScore != null && lootScore >= 90 && (
            <Badge variant="success" className="shrink-0 text-[10px]">Legendary</Badge>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-1">
          <Badge variant="outline" className="text-[10px]">
            {SEARCH_CATEGORY_LABELS[category] ?? category}
          </Badge>
          {matchScore != null && matchScore >= 60 && (
            <Badge variant="secondary" className="text-[10px]">{matchScore}% match</Badge>
          )}
          {formatRankBand(ranking.rankBand) && (
            <Badge variant="default" className="text-[10px] shrink-0">
              {formatRankBand(ranking.rankBand)}
            </Badge>
          )}
          <Badge variant="secondary" className="text-[10px]">Loot Score: {lootScore ?? "—"}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground line-clamp-2">{summary}</p>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{formatCurrency(estimatedValue)}</span>
          {lootScore != null && <span>Loot {lootScore}</span>}
          {locationLimits && (
            <span className="flex items-center gap-0.5">
              <MapPin className="h-3 w-3" />
              {locationLimits.slice(0, 40)}
            </span>
          )}
          {deadline && (
            <span className="flex items-center gap-0.5">
              <Clock className="h-3 w-3" />
              {deadline.toLocaleDateString()}
            </span>
          )}
        </div>
        <div className="rounded-md bg-muted/50 p-2 text-xs">
          <p className="flex items-center gap-1 font-medium text-primary mb-1">
            <Sparkles className="h-3 w-3" />
            Why ranked here
          </p>
          <p className="text-muted-foreground">{ranking.summary}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/opportunities/${id}`} className="text-xs text-primary hover:underline">
            View details →
          </Link>
          <Link href={compareUrl} className="text-xs text-muted-foreground hover:underline">
            Compare
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
