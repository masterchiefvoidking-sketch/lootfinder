import Link from "next/link";
import { getAllGoals } from "@/lib/services/oin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Target } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function GoalsIndexPage() {
  const goals = await getAllGoals();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/network"><ArrowLeft className="h-4 w-4" /> Back</Link>
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Target className="h-6 w-6 text-primary" />
          Goal Roadmaps
        </h1>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {goals.map((g) => (
          <Link key={g.slug} href={`/network/goals/${g.slug}`}>
            <Card className="hover:border-primary/40 h-full">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{g.goal}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{g.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
