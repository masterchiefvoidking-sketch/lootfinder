import { resolveUserId } from "@/lib/auth/scoping";
import { getAutomationSettings } from "@/lib/services/automation";
import { AutomationNav } from "@/components/automation/automation-nav";
import { ReminderSettingsForm } from "@/components/automation/reminder-settings-form";

export const dynamic = "force-dynamic";

export default async function ReminderSettingsPage() {
  const userId = await resolveUserId();
  const settings = await getAutomationSettings(userId);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reminder Settings</h1>
        <p className="text-sm text-muted-foreground">
          Customize deadline reminder intervals. Default: 7, 3, 1, and 0 days before.
        </p>
      </div>
      <AutomationNav />
      <ReminderSettingsForm settings={settings} />
    </div>
  );
}
