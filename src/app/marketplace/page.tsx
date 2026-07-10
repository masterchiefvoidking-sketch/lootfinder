import Link from "next/link";
import {
  getMarketplaceDashboard,
  getMarketplaceListings,
  seedMarketplaceListings,
} from "@/lib/services/marketplace";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import {
  LISTING_CATEGORY_LABELS,
  DEAL_RATING_LABELS,
  DEAL_RATING_COLORS,
  VALUE_ESTIMATE_DISCLAIMER,
} from "@/lib/marketplace";
import type { ListingCategory, DealRating } from "@/generated/prisma/client";
import { MarketplaceFilters } from "@/components/marketplace/marketplace-filters";
import { Store, MapPin, Bell, Heart, TrendingDown, Search } from "lucide-react";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    maxPrice?: string;
    maxDistance?: string;
    minSavings?: string;
    dealRating?: string;
    query?: string;
    sort?: string;
  }>;
}) {
  await seedMarketplaceListings();
  const params = await searchParams;

  const filters = {
    category: params.category as ListingCategory | undefined,
    maxPrice: params.maxPrice ? parseFloat(params.maxPrice) : undefined,
    maxDistance: params.maxDistance ? parseFloat(params.maxDistance) : undefined,
    minSavings: params.minSavings ? parseFloat(params.minSavings) : undefined,
    dealRating: params.dealRating as DealRating | undefined,
    query: params.query,
  };

  const sortBy = (params.sort as "savings" | "price" | "distance" | "confidence" | "date") ?? "savings";
  const [dashboard, listings] = await Promise.all([
    getMarketplaceDashboard(),
    getMarketplaceListings(filters, sortBy),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Store className="h-6 w-6 text-primary" />
          Marketplace & Price Intelligence
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          Discover unusually good deals with transparent price estimates and confidence levels.
          {VALUE_ESTIMATE_DISCLAIMER}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <MetricCard icon={Search} title="Active Listings" value={String(dashboard.totalActive)} />
        <MetricCard icon={TrendingDown} title="Legendary Deals" value={String(dashboard.legendaryDeals)} accent />
        <MetricCard icon={Store} title="Excellent Deals" value={String(dashboard.excellentDeals)} />
        <MetricCard icon={Bell} title="Unread Alerts" value={String(dashboard.unreadAlerts)} />
        <MetricCard icon={Heart} title="Saved" value={String(dashboard.savedCount)} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/marketplace/wishlist" className="text-primary hover:underline">Wishlists →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/marketplace/compare" className="text-primary hover:underline">Compare Listings →</Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/marketplace/alerts" className="text-primary hover:underline">Price Alerts →</Link>
      </div>

      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading filters…</div>}>
        <MarketplaceFilters />
      </Suspense>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Deal Feed</CardTitle>
        </CardHeader>
        <CardContent>
          {listings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No listings match your filters. Try adjusting criteria or add listings manually.</p>
          ) : (
            <div className="space-y-3">
              {listings.map((listing) => (
                <Link
                  key={listing.id}
                  href={`/marketplace/${listing.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border p-4 hover:bg-secondary/50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium truncate">{listing.title}</span>
                      <Badge variant="outline" className={DEAL_RATING_COLORS[listing.dealRating as DealRating] ?? ""}>
                        {DEAL_RATING_LABELS[listing.dealRating as DealRating] ?? listing.dealRating}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                      <span>{LISTING_CATEGORY_LABELS[listing.category as ListingCategory] ?? listing.category}</span>
                      {listing.brand && <span>{listing.brand}</span>}
                      {listing.location && (
                        <span className="flex items-center gap-0.5">
                          <MapPin className="h-3 w-3" />
                          {listing.location}
                          {listing.distanceMiles != null && ` (${Math.round(listing.distanceMiles)} mi)`}
                        </span>
                      )}
                      <span>{listing.confidenceScore}% confidence</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-bold">{formatCurrency(listing.price)}</div>
                    {listing.estimatedSavings > 0 && (
                      <div className="text-sm text-emerald-600 dark:text-emerald-400">
                        Est. save {formatCurrency(listing.estimatedSavings)}
                      </div>
                    )}
                    {(listing.estimatedMarketValue ?? 0) > 0 && (
                      <div className="text-xs text-muted-foreground">
                        Est. value {formatCurrency(listing.estimatedMarketValue ?? 0)}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {dashboard.analytics.totalPurchases > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Purchase Analytics</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3 text-sm">
            <Stat label="Avg Savings" value={formatCurrency(dashboard.analytics.averageSavings)} />
            <Stat label="Avg Purchase" value={formatCurrency(dashboard.analytics.averagePurchasePrice)} />
            <Stat label="Avg Distance" value={`${dashboard.analytics.averageDistanceMiles} mi`} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MetricCard({
  icon: Icon,
  title,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Icon className={`h-3.5 w-3.5 ${accent ? "text-primary" : ""}`} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className={`text-2xl font-bold ${accent ? "text-primary" : ""}`}>{value}</div>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
