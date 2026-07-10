import Link from "next/link";
import { getMarketplaceListings } from "@/lib/services/marketplace";
import { Button } from "@/components/ui/button";

export async function CompareSelector({ selectedIds }: { selectedIds: string[] }) {
  const listings = await getMarketplaceListings({}, "savings");

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Select listings to compare (add IDs to URL):</p>
      <div className="flex flex-wrap gap-2">
        {listings.slice(0, 8).map((l) => {
          const isSelected = selectedIds.includes(l.id);
          const newIds = isSelected
            ? selectedIds.filter((id) => id !== l.id)
            : [...selectedIds, l.id];
          return (
            <Link key={l.id} href={`/marketplace/compare?ids=${newIds.join(",")}`}>
              <Button size="sm" variant={isSelected ? "default" : "outline"}>
                {l.title.slice(0, 30)}{l.title.length > 30 ? "…" : ""}
              </Button>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
