import { resolveUserId } from "@/lib/auth/scoping";
import { getCalendarEvents } from "@/lib/services/command-center";
import { CalendarView } from "@/components/command-center/calendar-view";
import { CATEGORY_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; category?: string }>;
}) {
  const { month, category } = await searchParams;
  const base = month ? new Date(month + "-01") : new Date();
  const userId = await resolveUserId();
  const events = await getCalendarEvents(userId, base);

  let allEvents = [...events.deadlines, ...events.reminders];
  if (category) {
    allEvents = allEvents.filter((e) => "category" in e && e.category === category);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Calendar</h1>
        <p className="text-sm text-muted-foreground">
          Deadlines, reminders, and key dates across your opportunities.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <a
            key={key}
            href={`/calendar?category=${key}`}
            className="rounded-md border border-border px-2 py-1 hover:border-primary/40"
          >
            {label}
          </a>
        ))}
        {category && (
          <a href="/calendar" className="rounded-md border border-primary/40 px-2 py-1 text-primary">
            Clear filter
          </a>
        )}
      </div>
      <CalendarView
        month={base}
        events={allEvents}
      />
    </div>
  );
}
