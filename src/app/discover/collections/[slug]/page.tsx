import Link from "next/link";
import { notFound } from "next/navigation";
import { getCollectionOpportunities, seedDiscoveryData } from "@/lib/services/discovery";
import { DiscoveryResultCard } from "@/components/discovery/discovery-result-card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await seedDiscoveryData();
  const { slug } = await params;
  const data = await getCollectionOpportunities(slug);
  if (!data) notFound();

  const { collection, results } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/discover">
            <ArrowLeft className="h-4 w-4" />
            Back to Search
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{collection.name}</h1>
          <p className="text-sm text-muted-foreground">{collection.description}</p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{results.total} opportunities in this collection</p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {results.items.map((item) => (
          <DiscoveryResultCard
            key={item.id}
            id={item.id}
            title={item.title}
            summary={item.summary}
            category={item.category}
            estimatedValue={item.estimatedValue}
            lootScore={item.lootScore}
            matchScore={item.matchScore}
            deadline={item.deadline}
            locationLimits={item.locationLimits}
            ranking={item.ranking}
          />
        ))}
      </div>
    </div>
  );
}
