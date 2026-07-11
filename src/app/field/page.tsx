import Link from "next/link";
import { Smartphone } from "lucide-react";
import { requireProfileScope } from "@/lib/auth/profile-scope";
import { getFieldDashboardAction } from "./actions";
import { FieldDashboard } from "@/components/mobile/field-dashboard";
import { OfflineProvider } from "@/components/mobile/offline-provider";

export const dynamic = "force-dynamic";

export default async function FieldPage() {
  await requireProfileScope();
  const { dashboard, conflicts } = await getFieldDashboardAction();

  return (
    <OfflineProvider>
      <div className="page-container page-section max-w-full overflow-x-hidden">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Smartphone className="h-6 w-6 text-primary shrink-0" />
              Field Operations
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Capture, review, decide, and act — online or offline. Work is queued until sync completes.
            </p>
          </div>
          <Link href="/field/capture" className="text-sm text-primary hover:underline shrink-0 min-h-[44px] flex items-center">
            New capture →
          </Link>
        </div>
        <FieldDashboard
          data={dashboard}
          conflicts={conflicts.map((c) => ({ id: c.id, explanation: c.explanation }))}
        />
      </div>
    </OfflineProvider>
  );
}
