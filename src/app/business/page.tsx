import Link from "next/link";
import { HardHat } from "lucide-react";
import { requireProfileScope } from "@/lib/auth/profile-scope";
import { getBusinessWealthDashboard } from "@/lib/business";
import { BusinessDashboard } from "@/components/business/business-dashboard";

export const dynamic = "force-dynamic";

export default async function BusinessPage() {
  const { userId } = await requireProfileScope();
  const dashboard = await getBusinessWealthDashboard(userId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <HardHat className="h-6 w-6 text-primary" />
            Business Wealth Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Evidence-based opportunity discovery for contractors and construction businesses.
            Grants, rebates, bids, supplier promotions, and equipment deals — ranked for your profile.
            LootFinder never auto-submits bids or applications.
          </p>
        </div>
        <Link
          href="/copilot"
          className="text-sm text-primary hover:underline shrink-0"
        >
          Ask LootLord about business opportunities →
        </Link>
      </div>

      <BusinessDashboard data={dashboard} />
    </div>
  );
}
