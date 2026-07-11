import { resolveUserId } from "@/lib/auth/scoping";
import { getAutomationRules } from "@/lib/services/automation";
import { AutomationNav } from "@/components/automation/automation-nav";
import { RuleBuilder } from "@/components/automation/rule-builder";

export const dynamic = "force-dynamic";

export default async function AutomationRulesPage() {
  const userId = await resolveUserId();
  const rules = await getAutomationRules(userId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Automation Rules</h1>
        <p className="text-sm text-muted-foreground">
          Visible, editable rules that automate safe actions. Dangerous actions always require approval.
        </p>
      </div>
      <AutomationNav />
      <RuleBuilder rules={rules} />
    </div>
  );
}
