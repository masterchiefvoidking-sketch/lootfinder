"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS } from "@/lib/constants";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarEvent {
  id: string;
  title: string;
  date: Date | string;
  type: "deadline" | "reminder";
  category?: string;
  value?: number;
  opportunityId?: string | null;
}

export function CalendarView({
  month,
  events,
}: {
  month: Date;
  events: CalendarEvent[];
}) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const startPad = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const prevMonth = new Date(year, monthIndex - 1, 1);
  const nextMonth = new Date(year, monthIndex + 1, 1);
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

  const eventsByDay: Record<number, CalendarEvent[]> = {};
  for (const e of events) {
    const d = new Date(e.date);
    if (d.getMonth() !== monthIndex || d.getFullYear() !== year) continue;
    const day = d.getDate();
    if (!eventsByDay[day]) eventsByDay[day] = [];
    eventsByDay[day].push(e);
  }

  const cells: (number | null)[] = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">
          {month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </CardTitle>
        <div className="flex gap-1">
          <Link
            href={`/calendar?month=${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, "0")}`}
            className="p-1 rounded hover:bg-secondary"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <Link
            href={`/calendar?month=${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}`}
            className="p-1 rounded hover:bg-secondary"
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => (
            <div
              key={i}
              className={`min-h-20 rounded-md border p-1 text-xs ${
                day ? "border-border bg-card/20" : "border-transparent"
              }`}
            >
              {day && (
                <>
                  <div className="font-medium text-foreground mb-1">{day}</div>
                  <div className="space-y-0.5">
                    {(eventsByDay[day] ?? []).slice(0, 3).map((e) => (
                      <div key={e.id} className="truncate">
                        {e.type === "deadline" ? (
                          <Link
                            href={`/opportunities/${e.id}`}
                            className="block rounded bg-primary/10 px-1 py-0.5 text-[10px] hover:bg-primary/20"
                          >
                            {e.title}
                          </Link>
                        ) : (
                          <span className="block rounded bg-yellow-500/10 px-1 py-0.5 text-[10px]">
                            🔔 {e.title}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {events.slice(0, 20).map((e) => (
            <div key={`list-${e.id}-${e.type}`} className="flex items-center gap-2 text-sm">
              <Badge variant={e.type === "deadline" ? "secondary" : "outline"}>{e.type}</Badge>
              <span>{e.title}</span>
              {e.category && (
                <span className="text-xs text-muted-foreground">
                  {CATEGORY_LABELS[e.category]}
                </span>
              )}
              <span className="text-xs text-muted-foreground">
                {new Date(e.date).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
