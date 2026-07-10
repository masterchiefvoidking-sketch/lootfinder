import Link from "next/link";
import { getIndustryExplorer, seedOinData } from "@/lib/services/oin";
import { INDUSTRY_MAPS, enrichIndustryCounts } from "@/lib/oin";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { ArrowLeft, Factory } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function IndustriesPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  await seedOinData();
  const { slug } = await searchParams;

  if (slug) {
    const data = await getIndustryExplorer(slug);
    if (!data) {
      return <p className="p-8 text-muted-foreground">Industry not found</p>;
    }
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/network/industries"><ArrowLeft className="h-4 w-4" /> All Industries</Link>
        </Button>
        <h1 className="text-2xl font-bold">{data.map.name}</h1>
        <p className="text-sm text-muted-foreground">{data.map.description}</p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.opportunities.map((opp) => (
            <Link key={opp.id} href={`/network/explore/${opp.id}`}>
              <Card className="hover:border-primary/40 h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm line-clamp-2">{opp.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  <Badge variant="outline" className="text-[10px]">{opp.category}</Badge>
                  <p className="mt-2 font-medium">{formatCurrency(opp.estimatedValue)}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const opps = await prisma.opportunity.findMany({ select: { category: true } });
  const industries = enrichIndustryCounts(INDUSTRY_MAPS, opps);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/network"><ArrowLeft className="h-4 w-4" /> Back</Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Factory className="h-6 w-6 text-primary" />
          Industry Maps
        </h1>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {industries.map((ind) => (
          <Link key={ind.slug} href={`/network/industries?slug=${ind.slug}`}>
            <Card className="hover:border-primary/40 h-full">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{ind.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2">{ind.description}</p>
                <p className="text-xs text-primary mt-2">{ind.opportunityCount} matching opportunities</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
