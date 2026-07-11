import { PageHeader } from "@/components/ux/page-header";
import { CopilotPanel } from "@/components/copilot/copilot-panel";
import { Bot } from "lucide-react";

export const dynamic = "force-dynamic";

export default function CopilotPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <PageHeader
        title="LootLord"
        description="Executive intelligence grounded in your opportunities, ranking, verification, financial truth, and timeline. LootLord orchestrates canonical systems — it never invents data."
        icon={Bot}
        breadcrumbs={[{ label: "Command Center", href: "/" }, { label: "LootLord" }]}
      />
      <CopilotPanel />
    </div>
  );
}
