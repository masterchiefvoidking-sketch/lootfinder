import Link from "next/link";
import { getWishlists, getWishlistMatches } from "@/lib/services/marketplace";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { LISTING_CATEGORY_LABELS, DEAL_RATING_LABELS } from "@/lib/marketplace";
import type { ListingCategory } from "@/generated/prisma/client";
import { WishlistForm } from "@/components/marketplace/wishlist-form";
import { ArrowLeft, Heart } from "lucide-react";
import { parseJsonArray } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const wishlists = await getWishlists();

  const wishlistsWithMatches = await Promise.all(
    wishlists.map(async (w) => {
      const matches = await getWishlistMatches(w.id);
      return { wishlist: w, matches: matches.slice(0, 5) };
    })
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <Link href="/marketplace" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Heart className="h-6 w-6 text-primary" />
          Wishlists
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track items you want. Get notified when matching listings appear at your target price.
        </p>
      </div>

      <WishlistForm />

      {wishlistsWithMatches.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No wishlists yet. Create one above to start matching deals.
          </CardContent>
        </Card>
      ) : (
        wishlistsWithMatches.map(({ wishlist, matches }) => (
          <Card key={wishlist.id}>
            <CardHeader>
              <CardTitle className="text-base">{wishlist.name}</CardTitle>
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                {wishlist.targetPrice != null && <span>Target: {formatCurrency(wishlist.targetPrice)}</span>}
                {wishlist.maxDistanceMiles != null && <span>Max: {wishlist.maxDistanceMiles} mi</span>}
                {parseJsonArray(wishlist.keywords).map((k) => (
                  <span key={k} className="bg-secondary px-1.5 py-0.5 rounded">{k}</span>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {matches.length === 0 ? (
                <p className="text-sm text-muted-foreground">No matches yet.</p>
              ) : (
                <ul className="space-y-2">
                  {matches.map((m) => (
                    <li key={m.listing.id}>
                      <Link href={`/marketplace/${m.listing.id}`} className="flex justify-between text-sm hover:text-primary">
                        <span>{m.listing.title}</span>
                        <span className="font-medium">{formatCurrency(m.listing.price)} · {DEAL_RATING_LABELS[m.listing.dealRating]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
