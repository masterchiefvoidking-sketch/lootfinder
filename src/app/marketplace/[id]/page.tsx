import Link from "next/link";
import { notFound } from "next/navigation";
import { getListingDetail } from "@/lib/services/marketplace";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import {
  LISTING_CATEGORY_LABELS,
  CONDITION_LABELS,
  DEAL_RATING_LABELS,
  DEAL_RATING_COLORS,
  VALUE_ESTIMATE_DISCLAIMER,
} from "@/lib/marketplace";
import type { ListingCategory, ListingCondition, DealRating } from "@/generated/prisma/client";
import { SaveListingButton } from "@/components/marketplace/save-listing-button";
import { ArrowLeft, MapPin, ExternalLink, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getListingDetail(id);
  if (!data) notFound();

  const { listing, breakdown, travel, worthDriving, opportunity } = data;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <Link href="/marketplace" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{listing.title}</h1>
            <Badge variant="outline" className={DEAL_RATING_COLORS[listing.dealRating]}>
              {DEAL_RATING_LABELS[listing.dealRating]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">{listing.ratingExplanation}</p>
        </div>
        <SaveListingButton listingId={listing.id} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-3xl font-bold">{formatCurrency(listing.price)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Est. Market Value</span>
              <span>{formatCurrency(breakdown.estimatedValue)}</span>
            </div>
            <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
              <span>Est. Savings</span>
              <span className="font-medium">{formatCurrency(breakdown.estimatedSavings)} ({breakdown.percentDifference}%)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Confidence</span>
              <span>{breakdown.marketConfidence}%</span>
            </div>
            {listing.negotiable && <Badge variant="outline">Negotiable</Badge>}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Deal Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Reasons For</p>
              <ul className="list-disc list-inside space-y-0.5">
                {breakdown.reasonsFor.length > 0 ? breakdown.reasonsFor.map((r) => <li key={r}>{r}</li>) : <li className="text-muted-foreground">None identified</li>}
              </ul>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Reasons Against</p>
              <ul className="list-disc list-inside space-y-0.5">
                {breakdown.reasonsAgainst.length > 0 ? breakdown.reasonsAgainst.map((r) => <li key={r}>{r}</li>) : <li className="text-muted-foreground">None identified</li>}
              </ul>
            </div>
            {breakdown.unknownFactors.length > 0 && (
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> Unknown Factors
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                  {breakdown.unknownFactors.map((r) => <li key={r}>{r}</li>)}
                </ul>
              </div>
            )}
            <p className="sm:col-span-2 text-xs text-muted-foreground italic">{breakdown.conditionImpact}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Listing Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Category" value={LISTING_CATEGORY_LABELS[listing.category]} />
            <Row label="Condition" value={CONDITION_LABELS[listing.condition]} />
            {listing.brand && <Row label="Brand" value={listing.brand} />}
            {listing.model && <Row label="Model" value={listing.model} />}
            {listing.ageYears != null && <Row label="Age" value={`${listing.ageYears} years`} />}
            <Row label="Seller" value={listing.seller || "Unknown"} />
            {listing.location && (
              <Row label="Location" value={
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {listing.location}
                  {listing.distanceMiles != null && ` (${Math.round(listing.distanceMiles)} mi)`}
                </span>
              } />
            )}
            {listing.listingUrl && (
              <a href={listing.listingUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1 text-sm">
                <ExternalLink className="h-3 w-3" /> View original listing
              </a>
            )}
            {listing.description && <p className="text-muted-foreground pt-2">{listing.description}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Opportunity Calculator</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Purchase Price" value={formatCurrency(opportunity.purchasePrice)} />
            <Row label="Travel (est.)" value={formatCurrency(opportunity.travelCost)} />
            <Row label="Taxes (est.)" value={formatCurrency(opportunity.taxes)} />
            <Row label="Fees (est.)" value={formatCurrency(opportunity.fees)} />
            <Row label="Repairs (est.)" value={formatCurrency(opportunity.repairs)} />
            <div className="border-t border-border pt-2 flex justify-between font-medium">
              <span>Est. Total Cost</span>
              <span>{formatCurrency(opportunity.estimatedTotalCost)}</span>
            </div>
            <Row label="Est. Market Value" value={formatCurrency(opportunity.estimatedMarketValue)} />
            {worthDriving && (
              <p className={`text-xs pt-2 ${worthDriving.worthIt ? "text-emerald-600" : "text-amber-600"}`}>
                {worthDriving.reason}
              </p>
            )}
            <p className="text-xs text-muted-foreground italic pt-2">{VALUE_ESTIMATE_DISCLAIMER}</p>
          </CardContent>
        </Card>
      </div>

      {listing.comparables.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Comparable Listings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              {listing.comparables.map((c) => (
                <div key={c.id} className="flex justify-between border-b border-border/50 pb-2">
                  <span>{c.title} {c.isVerified && <Badge variant="outline" className="ml-1 text-xs">Verified</Badge>}</span>
                  <span className="font-medium">{formatCurrency(c.price)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {listing.history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Listing History</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm">
              {listing.history.map((h) => (
                <li key={h.id} className="text-muted-foreground">
                  <span className="text-foreground">{h.eventType}</span>
                  {h.field && `: ${h.previousValue} → ${h.newValue}`}
                  <span className="text-xs ml-2">{h.createdAt.toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}
